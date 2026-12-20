// Realistic sample data for the first preview. Built lazily in the browser, never at module scope.
import { DEPARTMENTS, scoreAttempt } from "../rules";
import type {
  Assessment,
  Attempt,
  ProctorLog,
  Question,
  Result,
  Settings,
  User,
  Year,
} from "../types";

export interface Db {
  users: User[];
  assessments: Assessment[];
  questions: Question[];
  attempts: Attempt[];
  results: Result[];
  logs: ProctorLog[];
  settings: Settings;
}

export const DEMO_STUDENT = { email: "student@examdesk.edu", password: "student123" };
export const DEMO_ADMIN = { email: "admin@examdesk.edu", password: "admin123" };

function rng(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Q = [string, [string, string, string, string], number];
const BANK: Record<string, Q[]> = {
  c: [
    ["Which header file declares printf()?", ["stdlib.h", "stdio.h", "string.h", "math.h"], 1],
    [
      "On a typical 64-bit system, what is the size of a pointer?",
      ["2 bytes", "4 bytes", "8 bytes", "16 bytes"],
      2,
    ],
    ["Which operator accesses a structure member through a pointer?", ["->", ".", "*", "&"], 0],
    ["What does sizeof(char) always evaluate to?", ["0", "2", "4", "1"], 3],
    [
      "Which loop is guaranteed to run its body at least once?",
      ["for", "while", "do-while", "None of these"],
      2,
    ],
    [
      "Which function releases memory allocated by malloc()?",
      ["delete()", "free()", "remove()", "clear()"],
      1,
    ],
  ],
  ds: [
    [
      "Which data structure follows the LIFO principle?",
      ["Queue", "Linked list", "Stack", "Tree"],
      2,
    ],
    [
      "What is the worst-case time complexity of binary search?",
      ["O(log n)", "O(1)", "O(n)", "O(n log n)"],
      0,
    ],
    [
      "Which traversal of a binary search tree visits keys in sorted order?",
      ["Preorder", "Inorder", "Postorder", "Level order"],
      1,
    ],
    [
      "Which structure is used for breadth-first search of a graph?",
      ["Stack", "Heap", "Hash table", "Queue"],
      3,
    ],
    [
      "What is the average-case time complexity of quicksort?",
      ["O(n)", "O(n log n)", "O(n²)", "O(log n)"],
      1,
    ],
    [
      "A full binary tree with n leaves has how many internal nodes?",
      ["n − 1", "n", "2n", "n + 1"],
      0,
    ],
  ],
  dbms: [
    ["Which normal form removes transitive dependencies?", ["1NF", "2NF", "3NF", "4NF"], 2],
    [
      "Which SQL clause filters groups after aggregation?",
      ["WHERE", "HAVING", "ORDER BY", "DISTINCT"],
      1,
    ],
    [
      "Which key uniquely identifies each row of a table?",
      ["Primary key", "Foreign key", "Composite index", "Check constraint"],
      0,
    ],
    [
      "In ACID, what does the letter I stand for?",
      ["Integrity", "Indexing", "Iteration", "Isolation"],
      3,
    ],
    [
      "Which join returns only rows that match in both tables?",
      ["Left join", "Inner join", "Right join", "Full outer join"],
      1,
    ],
    [
      "Which command removes all rows but keeps the table structure?",
      ["DROP", "ALTER", "TRUNCATE", "REVOKE"],
      2,
    ],
  ],
  os: [
    [
      "Which scheduling algorithm can starve long processes?",
      [
        "First come, first served",
        "Round robin",
        "Shortest job first",
        "Multilevel feedback with ageing",
      ],
      2,
    ],
    [
      "Which of these is NOT a necessary condition for deadlock?",
      ["Mutual exclusion", "Hold and wait", "Circular wait", "Preemption"],
      3,
    ],
    [
      "A page fault occurs when the requested page is",
      ["not in main memory", "corrupted", "read-only", "in the cache"],
      0,
    ],
    [
      "Which technique gives the illusion of a very large main memory?",
      ["Spooling", "Virtual memory", "Buffering", "Swapping out the kernel"],
      1,
    ],
    [
      "A semaphore is mainly used for",
      ["memory allocation", "file compression", "process synchronisation", "disk scheduling"],
      2,
    ],
    [
      "Thrashing refers to",
      ["excessive paging activity", "a disk head crash", "CPU overheating", "a kernel panic"],
      0,
    ],
  ],
  cn: [
    [
      "Which OSI layer is responsible for routing?",
      ["Data link", "Transport", "Network", "Session"],
      2,
    ],
    [
      "Which protocol provides reliable, connection-oriented delivery?",
      ["UDP", "TCP", "ICMP", "ARP"],
      1,
    ],
    ["What is the default port for HTTPS?", ["80", "21", "25", "443"], 3],
    ["How many bits long is an IPv4 address?", ["32", "16", "64", "128"], 0],
    [
      "Which device operates mainly at the data link layer?",
      ["Hub", "Switch", "Router", "Repeater"],
      1,
    ],
    [
      "DNS is used to translate",
      [
        "MAC addresses to IP addresses",
        "IP addresses to ports",
        "domain names to IP addresses",
        "URLs to HTML",
      ],
      2,
    ],
  ],
  math: [
    ["What is the derivative of sin x?", ["cos x", "−cos x", "−sin x", "tan x"], 0],
    ["What is the rank of the 3 × 3 identity matrix?", ["0", "1", "2", "3"], 3],
    ["What is ∫ (1/x) dx?", ["x²/2 + C", "−1/x² + C", "ln|x| + C", "eˣ + C"], 2],
    [
      "What are the eigenvalues of the diagonal matrix diag(2, 3)?",
      ["0 and 5", "2 and 3", "1 and 6", "5 and 6"],
      1,
    ],
    ["What is the Laplace transform of 1?", ["1/s", "s", "1/s²", "1"], 0],
    [
      "Two fair coins are tossed. What is the probability of two heads?",
      ["1/2", "1/3", "1/4", "1/8"],
      2,
    ],
  ],
  apt: [
    [
      "A train covers 120 km in 2 hours. What is its speed?",
      ["40 km/h", "50 km/h", "60 km/h", "80 km/h"],
      2,
    ],
    ["What comes next: 2, 6, 12, 20, ?", ["28", "30", "32", "36"], 1],
    ["What is 15% of 200?", ["20", "25", "35", "30"], 3],
    [
      "A finishes a job in 10 days and B in 15 days. Together they take",
      ["6 days", "5 days", "8 days", "12 days"],
      0,
    ],
    ["Which is the odd one out?", ["Triangle", "Square", "Circle", "Rectangle"], 2],
    ["₹40 is split in the ratio 3 : 5. What is the larger share?", ["₹15", "₹25", "₹20", "₹30"], 1],
  ],
  dl: [
    ["Which of these is a universal gate?", ["AND", "OR", "NAND", "XOR"], 2],
    ["What is the binary form of decimal 10?", ["1010", "1001", "1100", "0110"], 0],
    ["How many flip-flops does a mod-8 counter need?", ["2", "3", "4", "8"], 1],
    ["In Boolean algebra, A + A′ equals", ["0", "A", "A′", "1"], 3],
    ["How many bits make one byte?", ["4", "8", "16", "32"], 1],
    [
      "Which circuit selects one of many inputs?",
      ["Decoder", "Encoder", "Multiplexer", "Adder"],
      2,
    ],
  ],
};

interface Spec {
  name: string;
  desc: string;
  set: string;
  year: Year;
  start: number;
  end: number;
  dur: number;
  neg?: number;
  draft?: boolean;
  dept?: string;
  attempts?: number;
}
const SPECS: Spec[] = [
  {
    name: "Engineering Mathematics – Unit Test 1",
    desc: "Calculus, matrices and probability basics.",
    set: "math",
    year: 1,
    start: -21,
    end: -19,
    dur: 20,
  },
  {
    name: "Programming in C – Mid-Term",
    desc: "Pointers, loops, memory and the standard library.",
    set: "c",
    year: 1,
    start: -9,
    end: -7,
    dur: 20,
    neg: 0.5,
  },
  {
    name: "Weekly Aptitude Challenge",
    desc: "Quantitative aptitude and logical reasoning.",
    set: "apt",
    year: 1,
    start: -1,
    end: 3,
    dur: 15,
    attempts: 2,
  },
  {
    name: "Digital Logic – Quiz 1",
    desc: "Gates, number systems and combinational circuits.",
    set: "dl",
    year: 1,
    start: 5,
    end: 7,
    dur: 15,
  },
  {
    name: "Data Structures – Mid-Term",
    desc: "Stacks, queues, trees, searching and sorting.",
    set: "ds",
    year: 2,
    start: -26,
    end: -24,
    dur: 25,
    neg: 0.5,
  },
  {
    name: "Database Systems – Quiz 1",
    desc: "Normalisation, SQL and transactions.",
    set: "dbms",
    year: 2,
    start: -14,
    end: -12,
    dur: 20,
  },
  {
    name: "Digital Logic – Revision Test",
    desc: "Gates, counters and Boolean algebra.",
    set: "dl",
    year: 2,
    start: -6,
    end: -4,
    dur: 15,
  },
  {
    name: "Weekly Aptitude Challenge",
    desc: "Quantitative aptitude and logical reasoning.",
    set: "apt",
    year: 2,
    start: -1,
    end: 4,
    dur: 15,
    attempts: 2,
  },
  {
    name: "Programming Fundamentals – CSE Practice",
    desc: "Practice paper for the CSE department only.",
    set: "c",
    year: 2,
    start: -1,
    end: 6,
    dur: 20,
    dept: "CSE",
  },
  {
    name: "Circuits Refresher – ECE",
    desc: "Refresher for the ECE department only.",
    set: "dl",
    year: 2,
    start: -1,
    end: 5,
    dur: 15,
    dept: "ECE",
  },
  {
    name: "Operating Systems – Fundamentals",
    desc: "Scheduling, deadlocks and memory management.",
    set: "os",
    year: 2,
    start: 6,
    end: 8,
    dur: 25,
    neg: 0.25,
  },
  {
    name: "Data Structures – Lab Viva",
    desc: "Draft paper, not yet visible to students.",
    set: "ds",
    year: 2,
    start: 12,
    end: 13,
    dur: 20,
    draft: true,
  },
  {
    name: "Operating Systems – Mid-Term",
    desc: "Scheduling, deadlocks and memory management.",
    set: "os",
    year: 3,
    start: -18,
    end: -16,
    dur: 25,
    neg: 0.5,
  },
  {
    name: "Computer Networks – Quiz 1",
    desc: "OSI layers, protocols and addressing.",
    set: "cn",
    year: 3,
    start: -7,
    end: -5,
    dur: 20,
  },
  {
    name: "Database Systems – Placement Prep",
    desc: "Interview-style database questions.",
    set: "dbms",
    year: 3,
    start: -2,
    end: 3,
    dur: 20,
  },
  {
    name: "Aptitude – Campus Mock 1",
    desc: "Timed aptitude mock for campus drives.",
    set: "apt",
    year: 3,
    start: 4,
    end: 6,
    dur: 15,
  },
  {
    name: "Computer Networks – Final Review",
    desc: "Complete review of networking concepts.",
    set: "cn",
    year: 4,
    start: -20,
    end: -18,
    dur: 20,
  },
  {
    name: "Aptitude – Placement Mock",
    desc: "Full-length placement aptitude mock.",
    set: "apt",
    year: 4,
    start: -8,
    end: -6,
    dur: 15,
    neg: 0.5,
  },
  {
    name: "Operating Systems – Revision Test",
    desc: "Revision before placement interviews.",
    set: "os",
    year: 4,
    start: -1,
    end: 4,
    dur: 25,
  },
];

const NAMES = [
  "Ananya Iyer",
  "Rohan Verma",
  "Sneha Kulkarni",
  "Karthik Nair",
  "Divya Menon",
  "Aditya Rao",
  "Pooja Deshmukh",
  "Vikram Singh",
  "Aarav Sharma",
  "Meera Pillai",
  "Siddharth Reddy",
  "Ishita Banerjee",
  "Nikhil Gupta",
  "Lakshmi Narayanan",
  "Farhan Qureshi",
  "Tanvi Joshi",
  "Harsha Vardhan",
  "Priya Agarwal",
  "Arjun Malhotra",
  "Keerthana Suresh",
  "Manoj Yadav",
  "Riya Chatterjee",
  "Sai Teja",
  "Neha Kapoor",
  "Varun Krishnan",
  "Aishwarya Hegde",
  "Rahul Bose",
  "Swathi Raman",
  "Imran Sheikh",
  "Kavya Shetty",
  "Deepak Chauhan",
  "Nandini Patil",
];

const DEFAULT_INSTRUCTIONS = [
  "Each question has four options and exactly one correct answer.",
  "You can move between questions freely and change an answer until you submit.",
  "The assessment runs in fullscreen. Leaving fullscreen or switching tabs is recorded.",
  "The assessment is submitted automatically when the timer reaches zero.",
].join("\n");

export function buildSeed(nowMs: number): Db {
  const rand = rng(20261216);
  const day = 86_400_000;
  const iso = (ms: number) => new Date(ms).toISOString();
  const settings: Settings = { warningLimit: 3, limitAction: "auto_submit", passPercentage: 40 };

  const users: User[] = [
    {
      id: "adm_01",
      role: "admin",
      name: "Dr. Suma Krishnamurthy",
      email: DEMO_ADMIN.email,
      password: DEMO_ADMIN.password,
      rollNumber: "",
      year: null,
      department: "Examination Cell",
      section: "",
      active: true,
      createdAt: iso(nowMs - 200 * day),
    },
  ];
  const skill = new Map<string, number>();
  NAMES.forEach((name, i) => {
    const year = (Math.floor(i / 8) + 1) as Year;
    const demo = name === "Aarav Sharma";
    const department = demo ? "CSE" : (DEPARTMENTS[(i * 5 + year) % DEPARTMENTS.length] ?? "CSE");
    const id = `stu_${String(i + 1).padStart(2, "0")}`;
    users.push({
      id,
      role: "student",
      name,
      email: demo
        ? DEMO_STUDENT.email
        : `${name.toLowerCase().replace(/[^a-z]+/g, ".")}@examdesk.edu`,
      password: demo ? DEMO_STUDENT.password : "welcome123",
      rollNumber: `${27 - year}${department}${String(101 + i)}`,
      year,
      department,
      section: demo ? "A" : i % 3 === 0 ? "B" : "A",
      active: i !== 21,
      createdAt: iso(nowMs - (150 - i * 3) * day),
    });
    skill.set(id, demo ? 0.82 : 0.35 + rand() * 0.6);
  });

  const assessments: Assessment[] = [];
  const questions: Question[] = [];
  const attempts: Attempt[] = [];
  const results: Result[] = [];
  const logs: ProctorLog[] = [];

  SPECS.forEach((s, ai) => {
    const id = `asm_${String(ai + 1).padStart(2, "0")}`;
    const qs: Question[] = (BANK[s.set] ?? []).map((q, qi) => ({
      id: `${id}_q${qi + 1}`,
      assessmentId: id,
      text: q[0],
      options: [...q[1]],
      correctIndex: q[2],
      marks: 2,
    }));
    const a: Assessment = {
      id,
      name: s.name,
      description: s.desc,
      year: s.year,
      department: s.dept ?? null,
      section: null,
      durationMinutes: s.dur,
      totalMarks: qs.reduce((t, q) => t + q.marks, 0),
      startAt: iso(nowMs + s.start * day),
      endAt: iso(nowMs + s.end * day),
      maxAttempts: s.attempts ?? 1,
      negativeMarks: s.neg ?? 0,
      instructions: DEFAULT_INSTRUCTIONS,
      published: !s.draft,
      createdAt: iso(nowMs + (s.start - 6) * day),
    };
    assessments.push(a);
    questions.push(...qs);
    if (s.draft || s.start > 0) return;

    const ended = s.end < 0;
    for (const u of users) {
      if (u.role !== "student" || u.year !== s.year) continue;
      if (s.dept && u.department !== s.dept) continue;
      const demo = u.email === DEMO_STUDENT.email;
      if (ended ? !demo && rand() > 0.88 : demo || rand() > 0.35) continue;
      const sk = skill.get(u.id) ?? 0.5;
      const answers: Record<string, number> = {};
      for (const q of qs) {
        if (rand() < 0.07) continue;
        answers[q.id] =
          rand() < sk ? q.correctIndex : (q.correctIndex + 1 + Math.floor(rand() * 3)) % 4;
      }
      const startMs = ended
        ? nowMs + s.start * day + rand() * (s.end - s.start) * day * 0.9
        : nowMs - (0.1 + rand() * 0.8) * day;
      const endMs = startMs + s.dur * 60_000 * (0.5 + rand() * 0.45);
      const violations = rand() < 0.16 ? 1 + Math.floor(rand() * 3) : 0;
      const limitHit = violations >= settings.warningLimit;
      const at: Attempt = {
        id: `att_${id}_${u.id}`,
        assessmentId: id,
        studentId: u.id,
        startedAt: iso(startMs),
        deadline: iso(startMs + s.dur * 60_000),
        submittedAt: iso(endMs),
        status: "submitted",
        submitReason: limitHit ? "violations" : "manual",
        answers,
        marked: [],
        violations,
        flagged: false,
      };
      attempts.push(at);
      const sc = scoreAttempt(qs, answers, a.negativeMarks, settings.passPercentage);
      results.push({
        id: `res_${id}_${u.id}`,
        attemptId: at.id,
        assessmentId: id,
        studentId: u.id,
        ...sc,
        submittedAt: iso(endMs),
      });
      for (let v = 0; v < violations; v++) {
        const type =
          (["tab_switch", "fullscreen_exit", "window_blur"] as const)[Math.floor(rand() * 3)] ??
          "tab_switch";
        logs.push({
          id: `log_${at.id}_${v}`,
          attemptId: at.id,
          assessmentId: id,
          studentId: u.id,
          type,
          message:
            type === "tab_switch"
              ? "Switched to another tab"
              : type === "fullscreen_exit"
                ? "Left fullscreen mode"
                : "Exam window lost focus",
          at: iso(startMs + ((v + 1) * (endMs - startMs)) / (violations + 1)),
        });
      }
      if (limitHit) {
        logs.push({
          id: `log_${at.id}_auto`,
          attemptId: at.id,
          assessmentId: id,
          studentId: u.id,
          type: "auto_submit",
          message: "Warning limit reached – assessment submitted automatically",
          at: iso(endMs),
        });
      }
    }
  });

  return { users, assessments, questions, attempts, results, logs, settings };
}
