"""Build local playback data from restrained all-atom protein simulations."""
from pathlib import Path
from urllib.request import urlopen
import io, json, random, sys
import numpy as np
import openmm as mm
from openmm import app, unit
from pdbfixer import PDBFixer

ROOT = Path(__file__).resolve().parents[1]
structures = json.loads((ROOT / "src/brushStructures.json").read_text())
random.seed(731)

def run(entry):
    code = entry["code"]
    local = ROOT / "release" / (code + ".pdb")
    raw = local.read_bytes() if local.exists() else urlopen(
        f"https://files.rcsb.org/download/{code}.pdb", timeout=40).read()
    fixer = PDBFixer(pdbfile=io.StringIO(raw.decode("ascii")))
    chain = 0 if code == "2QMJ" else 1
    fixer.removeChains([i for i in range(fixer.topology.getNumChains()) if i != chain])
    fixer.removeHeterogens(False)
    fixer.findMissingResidues()
    fixer.missingResidues = {k:v for k,v in fixer.missingResidues.items()
                             if 0 < k[1] < fixer.topology.getNumResidues()}
    print(code, "internal gaps", fixer.missingResidues, flush=True)
    fixer.findMissingAtoms()
    fixer.addMissingAtoms(seed=731)
    fixer.addMissingHydrogens(6.5)
    topology = fixer.topology
    ff = app.ForceField("amber14/protein.ff14SB.xml")
    system = ff.createSystem(topology, nonbondedMethod=app.CutoffNonPeriodic,
                             nonbondedCutoff=1*unit.nanometer, constraints=app.HBonds)
    restraint = mm.CustomExternalForce("500*((x-x0)^2+(y-y0)^2+(z-z0)^2)")
    for param in ("x0","y0","z0"):
        restraint.addPerParticleParameter(param)
    atoms = list(topology.atoms())
    xyz = np.array(fixer.positions.value_in_unit(unit.nanometer))
    for a in atoms:
        if a.name == "CA":
            restraint.addParticle(a.index, xyz[a.index])
    system.addForce(restraint)
    integrator = mm.LangevinMiddleIntegrator(310, 2, .001)
    integrator.setRandomNumberSeed(731)
    sim = app.Simulation(topology, system, integrator, mm.Platform.getPlatformByName("CPU"), {"Threads":"4"})
    sim.context.setPositions(fixer.positions)
    print(code,len(atoms),"minimizing",flush=True)
    sim.minimizeEnergy(maxIterations=180)
    sim.context.setVelocitiesToTemperature(310,731)
    ligand = np.array(entry["ligand"])
    distance = np.linalg.norm(xyz[:,None,:]*10-ligand,axis=2).min(axis=1)
    pocket = {a.residue for a in atoms if distance[a.index] < 3.6 and a.element.symbol != "H"}
    ids = [a.index for a in atoms if a.residue in pocket]
    index = {j:i for i,j in enumerate(ids)}
    bonds = [[index[a.index], index[b.index]] for a,b in topology.bonds()
             if a.index in index and b.index in index]
    print(code,len(ids),"recording",flush=True)
    frames = []
    for i in range(101):
        if i:
            sim.step(10)
        state = sim.context.getState(getPositions=True, getEnergy=True)
        assert np.isfinite(state.getPotentialEnergy().value_in_unit(unit.kilojoules_per_mole))
        data = state.getPositions(asNumpy=True).value_in_unit(unit.angstrom)[ids]
        frames.append(np.rint((data-ligand.mean(axis=0))*100).astype(int).ravel().tolist())
    result = dict(code=code,total=len(atoms),frames=frames,bonds=bonds,
                  elements=[atoms[i].element.symbol for i in ids],
                  residues=sorted({a.name+a.id for a in pocket}))
    (ROOT / "src" / (code+".json")).write_bytes((json.dumps(result,separators=(",",":"))+"\n").encode())
    print(code,"done",flush=True)

for entry in structures:
    if len(sys.argv)==1 or entry["code"] in sys.argv[1:]:
        run(entry)
