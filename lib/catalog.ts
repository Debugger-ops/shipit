import { ADVANCED } from "./catalog.advanced";

export type Branch = "CSE/IT" | "ECE" | "EEE" | "Mechanical" | "Civil";
export type Level = "Beginner" | "Intermediate" | "Advanced";
export type Milestone = { title: string; detail: string };
export type Project = {
  slug: string; title: string; branches: Branch[]; level: Level; hours: number;
  pitch: string; stack: string[]; milestones: Milestone[]; resumeBullet: string;
  /** What you should already know; shown on the project page. */
  prereqs?: string[];
};

export const BRANCHES: Branch[] = ["CSE/IT", "ECE", "EEE", "Mechanical", "Civil"];
export const LEVELS: Level[] = ["Beginner", "Intermediate", "Advanced"];

const m = (title: string, detail: string): Milestone => ({ title, detail });

const BASE: Project[] = [
  {
    slug: "url-shortener", title: "URL Shortener with Analytics", branches: ["CSE/IT", "ECE", "EEE"], level: "Beginner", hours: 15,
    pitch: "Build a bit.ly-style service with click analytics. Teaches REST, databases, and caching in one small project.",
    stack: ["Node.js or Python", "PostgreSQL/SQLite", "Redis (optional)"],
    milestones: [
      m("Design the schema", "Tables: links(id, code, target_url, created_at) and clicks(link_id, ts, referrer, country). Write the SQL by hand first."),
      m("POST /shorten and GET /:code", "Generate a 7-char base62 code, store it, 302-redirect on lookup. Handle collisions and invalid URLs."),
      m("Record clicks", "Log every redirect without slowing it down (queue the insert or batch it). Verify with 1,000 requests using `ab` or `k6`."),
      m("Analytics page", "Show clicks per day, top referrers, and a simple chart. Add pagination."),
      m("Deploy and document", "Deploy free (Render/Fly/Railway), add a README with an architecture diagram and a load-test result."),
    ],
    resumeBullet: "Built a URL shortener handling {N} redirects/sec in load tests, with click analytics, base62 code generation, and collision handling.",
  },
  {
    slug: "student-expense-tracker", title: "Expense Tracker with Budgets", branches: ["CSE/IT", "ECE", "EEE", "Mechanical", "Civil"], level: "Beginner", hours: 12,
    pitch: "A mobile-friendly web app to log expenses, set monthly budgets, and see category charts. Great first full-stack project.",
    stack: ["React or Next.js", "Any SQL DB", "Chart library"],
    milestones: [
      m("Wireframe 3 screens", "Add expense, monthly overview, budget settings. Sketch in Figma or on paper before coding."),
      m("CRUD for expenses", "Amount, category, date, note. Validate input on both client and server."),
      m("Budgets and alerts", "Per-category monthly budget; show a warning at 80% and 100% spent."),
      m("Charts and CSV export", "Pie by category, line by day. Export the month as CSV."),
      m("Auth and deploy", "Add login so data is per user. Deploy and write a README with screenshots."),
    ],
    resumeBullet: "Developed a full-stack expense tracker with per-user auth, budget alerts, and CSV export; deployed on {platform}.",
  },
  {
    slug: "rest-api-rate-limiter", title: "Rate Limiter Library", branches: ["CSE/IT"], level: "Intermediate", hours: 20,
    pitch: "Implement token-bucket and sliding-window rate limiters as a reusable library with middleware for a web framework.",
    stack: ["Any backend language", "Redis", "Docker"],
    milestones: [
      m("Token bucket in memory", "Implement allow(key) with refill rate and burst size. Write unit tests including time-based edge cases with a fake clock."),
      m("Sliding window log/counter", "Implement a second algorithm and compare memory use and accuracy."),
      m("Redis-backed version", "Use a Lua script so check-and-decrement is atomic across multiple app instances."),
      m("Framework middleware", "Expose as middleware returning 429 with Retry-After and X-RateLimit-* headers."),
      m("Benchmark and publish", "Benchmark ops/sec for each algorithm, publish to npm/PyPI, and document trade-offs."),
    ],
    resumeBullet: "Authored an open-source rate-limiting library (token bucket + sliding window) with atomic Redis backend, benchmarked at {N} ops/sec.",
  },
  {
    slug: "realtime-chat", title: "Real-time Chat with Rooms", branches: ["CSE/IT", "ECE"], level: "Intermediate", hours: 25,
    pitch: "WebSocket chat with rooms, presence, typing indicators, and message history that survives server restarts.",
    stack: ["WebSockets/Socket.IO", "Node.js", "PostgreSQL", "Redis pub/sub"],
    milestones: [
      m("Single-room chat", "Broadcast messages over WebSockets; handle disconnects and reconnects cleanly."),
      m("Rooms and presence", "Join/leave rooms, show who is online. Store membership in Redis."),
      m("Persistent history", "Save messages to Postgres; load the last 50 on join with cursor-based pagination."),
      m("Scale to 2 instances", "Run two server instances behind a proxy and use Redis pub/sub so rooms work across them."),
      m("Harden", "Auth for sockets, rate-limit senders, sanitize content, write a load test with 500 clients."),
    ],
    resumeBullet: "Built a horizontally scalable real-time chat (WebSockets + Redis pub/sub) supporting {N} concurrent connections.",
  },
  {
    slug: "ml-resume-screener", title: "Explainable Resume Ranker", branches: ["CSE/IT", "ECE"], level: "Intermediate", hours: 30,
    pitch: "Rank resumes against a job description using embeddings and show which phrases drove each score.",
    stack: ["Python", "sentence-transformers or TF-IDF", "FastAPI", "Streamlit"],
    milestones: [
      m("Collect and clean data", "Gather 50+ public job descriptions and anonymised sample resumes. Write a text-cleaning pipeline."),
      m("Baseline with TF-IDF", "Cosine similarity ranking. Record precision@5 against a hand-labelled set."),
      m("Embedding model", "Swap in sentence embeddings, compare to baseline in a results table."),
      m("Explanations", "Highlight top matching skills and missing keywords per resume."),
      m("API + demo UI", "Serve via FastAPI, build a Streamlit demo, document limitations and bias risks."),
    ],
    resumeBullet: "Built an explainable resume-ranking tool; embeddings improved precision@5 from {X}% to {Y}% over a TF-IDF baseline.",
  },
  {
    slug: "kafka-event-pipeline", title: "Event Pipeline with Kafka", branches: ["CSE/IT", "ECE", "EEE"], level: "Advanced", hours: 35,
    pitch: "Ingest simulated events, process them as a stream, and serve live aggregates. Shows distributed-systems fundamentals.",
    stack: ["Kafka", "Docker Compose", "Python/Java/Node consumers", "PostgreSQL"],
    milestones: [
      m("Local cluster", "Run Kafka + ZooKeeper/KRaft via Docker Compose. Create topics with 3 partitions."),
      m("Producer", "Emit 1,000 events/sec of JSON (e.g. sensor readings). Add schema validation."),
      m("Consumer group", "Run 3 consumers, show partition rebalancing when one dies, and demonstrate at-least-once vs idempotent handling."),
      m("Windowed aggregates", "Compute 1-minute averages and store them in Postgres; expose via an API."),
      m("Failure testing + write-up", "Kill brokers/consumers and record what happens. Write a blog post with diagrams."),
    ],
    resumeBullet: "Designed a Kafka-based streaming pipeline processing {N} events/sec with consumer groups and idempotent writes; documented failure-mode testing.",
  },
  {
    slug: "iot-weather-station", title: "IoT Weather Station with Dashboard", branches: ["ECE", "EEE", "CSE/IT"], level: "Beginner", hours: 18,
    pitch: "ESP32 + sensors publish readings over MQTT to a live web dashboard. Bridges embedded and web skills.",
    stack: ["ESP32/Arduino", "DHT22/BMP280", "MQTT (Mosquitto)", "Grafana or a small web app"],
    milestones: [
      m("Read sensors", "Wire the sensor, read temperature/humidity/pressure over serial, and calibrate against a reference thermometer."),
      m("Publish over MQTT", "Send JSON every 10 s with timestamp and device id. Handle Wi-Fi drops with reconnect logic."),
      m("Store data", "Subscribe with a small service and write to InfluxDB or SQLite."),
      m("Dashboard", "Live chart + 24 h history. Add a threshold alert (e.g. heat warning)."),
      m("Enclosure and docs", "Power budget calculation, wiring diagram, photos, and a README."),
    ],
    resumeBullet: "Built an ESP32 MQTT weather station with live dashboard; reduced reconnect data loss to {X}% via buffered publishing.",
  },
  {
    slug: "pid-motor-controller", title: "PID Motor Speed Controller", branches: ["EEE", "ECE", "Mechanical"], level: "Intermediate", hours: 25,
    pitch: "Control DC motor speed with an encoder and a tuned PID loop, with plots proving the response.",
    stack: ["Arduino/STM32", "DC motor + encoder", "H-bridge driver", "Python/MATLAB for plots"],
    milestones: [
      m("Open-loop characterisation", "Record speed vs PWM duty. Plot it and identify dead-zone and saturation."),
      m("Measure speed", "Count encoder pulses in fixed intervals; filter noise with a moving average."),
      m("Implement PID", "Fixed-rate control loop (e.g. 100 Hz), anti-windup, output clamping."),
      m("Tune and compare", "Tune with Ziegler-Nichols, then manually. Record rise time, overshoot, settling time for each."),
      m("Disturbance test + report", "Load the shaft and log recovery. Write a 2-page report with step-response plots."),
    ],
    resumeBullet: "Implemented a 100 Hz PID speed controller achieving {X}% overshoot and {Y} ms settling time; verified under load disturbance.",
  },
  {
    slug: "solar-mppt-sim", title: "Solar MPPT Charge Controller Simulation", branches: ["EEE", "ECE"], level: "Advanced", hours: 30,
    pitch: "Model a PV panel and boost converter, then implement Perturb & Observe MPPT and compare it with a fixed duty cycle.",
    stack: ["MATLAB/Simulink or Python (PySpice)", "Optional: hardware prototype"],
    milestones: [
      m("PV panel model", "Single-diode model; reproduce I-V and P-V curves at 1000, 600, 300 W/m²."),
      m("Boost converter", "Design inductor/capacitor for a target ripple. Show calculations."),
      m("P&O MPPT", "Implement the algorithm; tune step size to trade tracking speed vs oscillation."),
      m("Irradiance step test", "Compare MPPT vs fixed duty: energy harvested over a cloudy-day profile."),
      m("Report", "Include equations, plots, and tracking efficiency table."),
    ],
    resumeBullet: "Simulated a PV + boost MPPT system; P&O tracking harvested {X}% more energy than fixed duty over a variable-irradiance profile.",
  },
  {
    slug: "fpga-uart", title: "UART Transceiver on FPGA", branches: ["ECE", "EEE", "CSE/IT"], level: "Intermediate", hours: 22,
    pitch: "Design a UART TX/RX in Verilog/VHDL with a testbench and run it on a board talking to a PC terminal.",
    stack: ["Verilog or VHDL", "Vivado/Quartus/open-source toolchain", "FPGA dev board"],
    milestones: [
      m("Baud generator", "Parametrised clock divider with a testbench that proves the baud error is below 2%."),
      m("Transmitter FSM", "Idle/start/data/stop states; simulate sending 0x55 and 0xA3."),
      m("Receiver with oversampling", "16x oversampling, mid-bit sampling, framing-error flag."),
      m("Loopback and constrained random tests", "Self-checking testbench sending 1,000 random bytes."),
      m("Hardware demo", "Echo characters from a PC terminal; record timing reports and resource usage."),
    ],
    resumeBullet: "Designed and verified a UART in Verilog with self-checking testbench; deployed on FPGA using {X} LUTs.",
  },
  {
    slug: "cad-gearbox", title: "Parametric Gearbox in CAD with FEA", branches: ["Mechanical"], level: "Intermediate", hours: 30,
    pitch: "Design a two-stage spur gearbox with parametric sketches, then verify gear tooth stress analytically and with FEA.",
    stack: ["SolidWorks/Fusion 360/FreeCAD", "ANSYS/Fusion simulation", "Excel/Python for calcs"],
    milestones: [
      m("Requirements", "Define power, input speed, ratio, and life. Choose materials."),
      m("Gear calculations", "Lewis bending and Hertz contact stress by hand; put them in a spreadsheet."),
      m("Parametric 3D model", "Drive geometry from a table of parameters so changing the ratio updates the assembly."),
      m("FEA validation", "Mesh convergence study; compare FEA stress with your hand calculation and explain the gap."),
      m("Drawings and BOM", "Dimensioned drawings with tolerances, bill of materials, and a render."),
    ],
    resumeBullet: "Designed a parametric two-stage gearbox; FEA peak stress within {X}% of analytical Lewis/Hertz estimates.",
  },
  {
    slug: "line-follower-robot", title: "Line-Following Robot with PID", branches: ["Mechanical", "ECE", "EEE"], level: "Beginner", hours: 16,
    pitch: "A classic that still impresses when documented well: sensor array, PID steering, and lap-time logging.",
    stack: ["Arduino", "IR sensor array", "Motor driver", "3D-printed or acrylic chassis"],
    milestones: [
      m("Build the chassis", "Mount sensors close to the front. Record geometry decisions."),
      m("Sensor calibration", "Read raw values on black/white and compute thresholds automatically at start-up."),
      m("Proportional control", "Steer by weighted sensor position, then add D term and compare lap times."),
      m("Handle sharp turns and gaps", "Add a lost-line recovery behaviour."),
      m("Lap-time table and video", "Run 10 laps per tuning, record results, and film a short demo."),
    ],
    resumeBullet: "Built a PID line-following robot; reduced lap time by {X}% through derivative tuning and lost-line recovery.",
  },
  {
    slug: "truss-optimizer", title: "Truss Analysis and Optimisation Tool", branches: ["Civil", "Mechanical", "CSE/IT"], level: "Intermediate", hours: 25,
    pitch: "Write a program that solves 2D truss forces via the stiffness method and searches for lighter designs that stay safe.",
    stack: ["Python (NumPy)", "Matplotlib", "Optional: SAP2000 for cross-check"],
    milestones: [
      m("Direct stiffness solver", "Assemble the global stiffness matrix, apply supports and loads, solve for displacements."),
      m("Validate", "Reproduce three textbook trusses and compare member forces with hand calculations."),
      m("Visualise", "Plot deformed shape and colour members by tension/compression."),
      m("Optimise", "Vary member areas or joint positions to minimise weight subject to stress and buckling limits."),
      m("Cross-check and report", "Compare against SAP2000 or another tool and document discrepancies."),
    ],
    resumeBullet: "Developed a 2D truss solver and optimiser matching SAP2000 within {X}%, reducing design weight by {Y}%.",
  },
  {
    slug: "traffic-flow-analysis", title: "Traffic Flow Analysis from Video", branches: ["Civil", "CSE/IT"], level: "Intermediate", hours: 28,
    pitch: "Count and classify vehicles from roadside video, then derive flow, density, and peak-hour factor for a junction.",
    stack: ["Python", "OpenCV", "YOLO or a pretrained detector", "Pandas"],
    milestones: [
      m("Collect footage", "Record 3 × 15 min clips from a safe vantage point with permission. Note date, time, and weather."),
      m("Detect and track", "Run a pretrained detector with a tracker; count crossings on a virtual line."),
      m("Validate the counts", "Manually count a 5 min clip and compute counting accuracy per vehicle class."),
      m("Traffic metrics", "Compute hourly flow, PCU-adjusted flow, and peak-hour factor using IRC conventions."),
      m("Recommendations", "Write a short study: bottlenecks and one proposed improvement with justification."),
    ],
    resumeBullet: "Built a computer-vision traffic counter with {X}% counting accuracy and derived PCU-adjusted peak-hour flow for a live junction.",
  },
  {
    slug: "open-source-first-pr", title: "Your First 3 Open-Source Pull Requests", branches: ["CSE/IT", "ECE", "EEE", "Mechanical", "Civil"], level: "Beginner", hours: 15,
    pitch: "A guided path from picking a repo to getting a PR merged: docs fix, small bug, then a real feature.",
    stack: ["Git", "GitHub", "Any language the repo uses"],
    milestones: [
      m("Pick 3 friendly repos", "Filter GitHub by `good first issue` and an active maintainer (commits within 30 days). Read CONTRIBUTING.md."),
      m("PR 1: docs or tests", "Fix a typo, clarify a setup step, or add a missing test. Learn the review loop."),
      m("PR 2: small bug", "Reproduce locally, write a failing test, fix it, and link the issue."),
      m("PR 3: small feature", "Discuss on the issue before coding. Keep the diff small."),
      m("Write it up", "Add the three PRs to your portfolio with what you learned from reviewers."),
    ],
    resumeBullet: "Contributed {N} merged pull requests to {repo}, including {feature/bugfix}, through maintainer code review.",
  },
];

export const PROJECTS: Project[] = [...BASE, ...ADVANCED];

export const getProject = (slug: string) => PROJECTS.find((p) => p.slug === slug);
