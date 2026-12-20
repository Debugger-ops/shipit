import type { Milestone, Project } from "./catalog";

const m = (title: string, detail: string): Milestone => ({ title, detail });

/** Advanced-tier projects: every milestone ends in a number, plot or table you can show. */
export const ADVANCED: Project[] = [
  {
    slug: "raft-kv-store", title: "Fault-Tolerant KV Store with Raft", branches: ["CSE/IT", "ECE"], level: "Advanced", hours: 50,
    pitch: "Implement leader election and log replication from the Raft paper, then prove it survives crashes and partitions with a Jepsen-style test harness.",
    prereqs: ["Comfortable with Go, Rust, or Java concurrency", "Basic networking (TCP/gRPC)"],
    stack: ["Go or Rust", "gRPC", "A deterministic network simulator", "Porcupine or Knossos (linearizability checker)"],
    milestones: [
      m("Leader election", "Implement RequestVote, randomized election timeouts and heartbeats. Test: kill the leader 100 times, record the p50/p99 time to a new leader."),
      m("Log replication", "Implement AppendEntries with the consistency check and commit index. Test: 3-node cluster replicates 10,000 entries identically on every node."),
      m("Persistence and snapshots", "Persist term, vote and log to disk before replying. Add snapshotting/log compaction. Test: crash and restart nodes mid-write without losing committed data."),
      m("Linearizable KV API", "Expose GET/PUT/CAS via clients that retry safely (client IDs + sequence numbers). Run the history through a linearizability checker."),
      m("Chaos testing and benchmark", "Inject partitions, delays and crashes from a seeded simulator. Report ops/sec and p99 latency for 3 and 5 nodes, plus every bug the chaos tests found."),
    ],
    resumeBullet: "Implemented the Raft consensus protocol in {language} (leader election, log replication, snapshots); verified linearizability under {N} injected partitions/crashes with a seeded chaos harness; {X} ops/sec at p99 {Y} ms on a {3|5}-node cluster.",
  },
  {
    slug: "lsm-storage-engine", title: "LSM-Tree Storage Engine", branches: ["CSE/IT"], level: "Advanced", hours: 45,
    pitch: "Build the storage layer behind RocksDB/Cassandra: memtable, write-ahead log, SSTables, bloom filters and compaction, then benchmark against SQLite.",
    prereqs: ["Data structures (skip lists / balanced trees)", "File I/O and binary formats"],
    stack: ["Rust, C++ or Go", "db_bench-style load generator", "SQLite (baseline)"],
    milestones: [
      m("Memtable + WAL", "Sorted in-memory table with a write-ahead log. Test: kill -9 during writes, replay the WAL, lose zero acknowledged writes."),
      m("SSTable format", "Flush the memtable to immutable sorted files with a sparse index and checksums. Test: corrupt one byte and detect it."),
      m("Bloom filters and read path", "Merge memtable + SSTables newest-first; add bloom filters. Report false-positive rate vs bits-per-key and the point-read speedup."),
      m("Compaction", "Implement leveled or size-tiered compaction with tombstone handling. Report write amplification and space amplification for a 10M-key workload."),
      m("Benchmark and write-up", "Compare fillrandom, readrandom and range-scan throughput against SQLite. Explain every surprising number in the README."),
    ],
    resumeBullet: "Built an LSM-tree storage engine in {language} with WAL crash recovery, SSTables, bloom filters ({FPR}% FPR) and leveled compaction; {X}x faster than SQLite on random writes, write amplification {W}.",
  },
  {
    slug: "rag-eval-pipeline", title: "RAG Pipeline with Measured Retrieval Quality", branches: ["CSE/IT", "ECE"], level: "Advanced", hours: 40,
    pitch: "Build retrieval-augmented question answering over a real corpus, then do what most demos skip: measure retrieval and answer quality and improve it with evidence.",
    prereqs: ["Python", "Basic ML vocabulary (embeddings, cosine similarity)"],
    stack: ["Python", "A vector index (FAISS, pgvector or Qdrant)", "BM25 (rank_bm25)", "An LLM API or local model"],
    milestones: [
      m("Corpus and gold set", "Pick a corpus (docs, papers, a government dataset). Hand-write 50+ questions with the passage that answers each. This is your test set."),
      m("Baselines", "Implement BM25 and dense retrieval. Report recall@5 and MRR for each on your gold set."),
      m("Hybrid retrieval + reranking", "Fuse BM25 and dense scores (RRF) and add a cross-encoder reranker. Report the delta over each baseline."),
      m("Generation with citations", "Answer using only retrieved passages, with citations. Measure faithfulness: the percent of claims supported by the cited text (graded on 30 answers by hand)."),
      m("Ablations and cost", "Vary chunk size, k and the reranker. Present a table of quality vs latency vs cost and justify the configuration you ship."),
    ],
    resumeBullet: "Built a RAG system over {N} documents; hybrid BM25+dense retrieval with reranking raised recall@5 from {A}% to {B}% and MRR from {C} to {D} on a hand-labelled {Q}-question set, at {L} ms p95 latency.",
  },
  {
    slug: "rtos-scheduler", title: "Preemptive RTOS Scheduler from Scratch", branches: ["ECE", "EEE", "CSE/IT"], level: "Advanced", hours: 40,
    pitch: "Write a tiny real-time kernel for an ARM Cortex-M or ESP32 board: context switching, priorities, mutexes, and measured worst-case latency.",
    prereqs: ["C and basic ARM/Xtensa architecture", "A dev board and a logic analyzer or scope (or a QEMU target)"],
    stack: ["C", "ARM Cortex-M (STM32) or ESP32", "GDB/OpenOCD", "Logic analyzer or oscilloscope"],
    milestones: [
      m("Context switch", "Implement a PendSV-based context switch between two tasks that toggle different GPIO pins. Capture both on a scope or logic analyzer."),
      m("Priority scheduler + tick", "Fixed-priority preemptive scheduling with a SysTick timebase and sleep(ms). Measure context-switch time in cycles."),
      m("Mutex with priority inheritance", "Reproduce priority inversion with three tasks, then fix it with priority inheritance. Show before/after traces."),
      m("Queues and ISR hand-off", "Add message queues and defer ISR work to a task. Measure interrupt-to-task latency over 100,000 events (min / mean / max)."),
      m("Schedulability analysis", "Run rate-monotonic analysis for your task set, compare predicted vs measured worst-case response times, and explain the gap."),
    ],
    resumeBullet: "Wrote a preemptive RTOS kernel in C for {board} with priority inheritance mutexes and message queues; context switch {X} cycles, worst-case interrupt-to-task latency {Y} us over {N} events.",
  },
  {
    slug: "kalman-sensor-fusion", title: "IMU Sensor Fusion with an Extended Kalman Filter", branches: ["ECE", "EEE", "Mechanical"], level: "Advanced", hours: 35,
    pitch: "Fuse a gyroscope, accelerometer and magnetometer (or GPS) into a stable orientation or position estimate, and quantify exactly how much better it is than naive methods.",
    prereqs: ["Linear algebra and probability", "Python/NumPy or MATLAB", "An IMU (MPU-6050/BNO055) or a public dataset such as EuRoC"],
    stack: ["Python/NumPy or MATLAB", "IMU breakout or EuRoC dataset", "Matplotlib"],
    milestones: [
      m("Characterize the sensors", "Log 10 minutes stationary. Compute gyro bias and noise density using an Allan variance plot."),
      m("Naive baselines", "Integrate the gyro alone and use accelerometer-only tilt. Plot drift and noise against a reference (a motor-driven angle or dataset ground truth)."),
      m("Complementary filter", "Tune alpha and report RMSE against ground truth."),
      m("Extended Kalman filter", "Implement the EKF with a quaternion state. Tune Q and R using your Allan variance numbers, not by guessing."),
      m("Evaluate and stress-test", "Compare all three on RMSE (degrees). Test with vibration and a magnetic disturbance, and report where each method breaks."),
    ],
    resumeBullet: "Implemented a quaternion EKF fusing gyro, accelerometer and magnetometer; cut orientation RMSE from {A} deg (gyro integration) to {B} deg, with noise parameters derived from Allan variance analysis.",
  },
  {
    slug: "foc-bldc-drive", title: "Field-Oriented Control of a BLDC/PMSM Drive", branches: ["EEE", "ECE"], level: "Advanced", hours: 45,
    pitch: "Model and control a PMSM with Clarke/Park transforms and cascaded PI loops. Validate speed and torque response, and measure current THD.",
    prereqs: ["Electrical machines and power electronics basics", "Control systems (PID, bode plots)", "MATLAB/Simulink or Python (SciPy)"],
    stack: ["MATLAB/Simulink or Python", "PMSM dq-model", "SVPWM", "Optional: C on a motor-control MCU"],
    milestones: [
      m("Motor and inverter model", "Build the dq-frame PMSM model and a three-phase inverter. Verify open-loop back-EMF and torque against datasheet constants."),
      m("Transforms and SVPWM", "Implement Clarke/Park and space-vector PWM. Show the phase voltages and the reconstructed vector hexagon."),
      m("Current loops", "Tune the d/q PI controllers with decoupling. Report rise time, overshoot and bandwidth for a current step."),
      m("Speed loop and disturbances", "Add the outer speed PI. Apply a load-torque step and report speed dip, recovery time and steady-state error."),
      m("Quality metrics", "Compute phase-current THD, torque ripple and efficiency across the speed range. Compare against a simple V/f drive."),
    ],
    resumeBullet: "Designed and simulated field-oriented control of a {kW} kW PMSM: current loop bandwidth {X} Hz, speed overshoot {Y}%, phase-current THD {Z}%; {W}% less torque ripple than V/f control.",
  },
  {
    slug: "heat-sink-cfd", title: "Heat Sink Optimisation with CFD", branches: ["Mechanical"], level: "Advanced", hours: 40,
    pitch: "Simulate forced-convection cooling of an electronics heat sink, verify the mesh, validate against theory, then optimise fin geometry for the lowest thermal resistance.",
    prereqs: ["Heat transfer and fluid mechanics", "Basic CAD", "OpenFOAM, Ansys Fluent or COMSOL (free student licenses exist)"],
    stack: ["CAD (FreeCAD/SolidWorks)", "OpenFOAM or Ansys Fluent", "Python for post-processing"],
    milestones: [
      m("Hand calculation first", "Estimate thermal resistance from fin-array correlations (Nusselt number, fin efficiency). This is the number the simulation must roughly match."),
      m("Geometry and mesh", "Parametrize fin count, thickness and height. Build the mesh with boundary-layer refinement and report y+."),
      m("Mesh independence", "Run 3 mesh sizes. Show the junction temperature changes by less than 2% between the last two and report the GCI."),
      m("Validation", "Compare simulated thermal resistance with the hand calculation (and a published case if you can). Explain any gap larger than 15%."),
      m("Optimisation", "Sweep or optimise fin count and spacing for a fixed fan curve or pressure drop. Plot Pareto of thermal resistance vs pressure drop."),
    ],
    resumeBullet: "Optimised a forced-convection heat sink via CFD (mesh-independent to {X}%, validated within {Y}% of analytical theory), reducing thermal resistance by {Z}% at equal pressure drop.",
  },
  {
    slug: "seismic-frame-analysis", title: "Seismic Analysis of a Multi-Storey RC Frame", branches: ["Civil"], level: "Advanced", hours: 40,
    pitch: "Analyse and design a G+5 reinforced-concrete frame for earthquake loads per IS 1893 and IS 456/13920, and cross-check the software against hand calculations.",
    prereqs: ["Structural analysis and RCC design", "ETABS/STAAD/SAP2000 or OpenSees"],
    stack: ["ETABS, STAAD.Pro or OpenSees", "IS 1893, IS 456, IS 13920", "Python or Excel for checks"],
    milestones: [
      m("Model and gravity loads", "Model the frame, assign dead/live loads, and verify total reaction equals applied load within 1%."),
      m("Hand-check one frame", "Do a portal-method or moment-distribution check on one bay and compare member forces with the software."),
      m("Equivalent static analysis", "Compute seismic weight, time period and base shear per IS 1893. Compare the empirical period with the modal period."),
      m("Response spectrum analysis", "Run modal analysis to 90%+ mass participation and compare base shear and storey drifts against the static method."),
      m("Design and detailing check", "Design one beam and one column to IS 456/13920. Report drift against the 0.4% limit and the strong-column weak-beam check."),
    ],
    resumeBullet: "Analysed and designed a G+{N} RC frame to IS 1893/456/13920 using equivalent-static and response-spectrum methods; software verified against hand calculation within {X}%, max storey drift {Y}% (limit 0.4%).",
  },
];
