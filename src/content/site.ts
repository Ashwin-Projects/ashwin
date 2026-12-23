// All copy for the site lives in this file. Edit text here; components only render it.

const GH = "https://github.com/Ashwin-Projects";

export type Link = { label: string; href: string };
export type NavLink = Link & { short?: string }; // short: the label on phones, where space is tight

export type Study = {
  id: string;
  title: string;
  status: string;
  question: string;
  finding: string;
  details: string[];
  definition?: string;
  limits: string;
  scene?: { label: string; headline: string; condition: string; limit: string; more: string };
  figure: { src?: string; chart?: "fisheye-auc" | "detector-silent" | "rapid-recall"; alt: string; caption: string; sourceUrl: string; sourceLabel?: string };
  chartText?: ChartText;
  fullNumbers?: { caption: string; columns: string[]; rows: string[][]; note?: string };
  links: Link[];
};

export type ChartText = {
  panelA: { title: string; xLabel: string; yLabel: string; left: string; right: string; medianLabel: string; note: string };
  panelB: {
    title: string; xLabel: string; note: string;
    rows: { key: string; label: string; reported: string; primary: boolean }[];
  };
};

export const site = {
  meta: {
    title: "Ashwin Lakshminarasimhan | AI Security and Computer Vision",
    description:
      "CSE undergrad researching adversarial robustness and reliability of person detectors, including under fisheye distortion.",
    shareImage: "/share.png",
    shareAlt: "A camera lens on a dark background beside the name Ashwin Lakshminarasimhan and the words AI security and computer vision.",
  },

  hero: {
    name: "Ashwin Lakshminarasimhan",
    role: "AI security and computer vision",
    tagline: "CSE undergrad obsessed with finding where vision models break.",
    links: [
      { label: "Research", href: "#research" },
      { label: "CV", href: "/Ashwin_Lakshminarasimhan_CV.pdf" },
      { label: "GitHub", href: GH },
    ] satisfies Link[],
  },

  nav: [
    { label: "Research", href: "#research" },
    { label: "Experience", short: "Work", href: "#experience" },
    { label: "Projects", href: "#projects" },
    { label: "Contact", href: "#contact" },
  ] satisfies NavLink[],

  about: {
    heading: "What I do",
    body:
      "AI cameras that count people in shops, offices and stations can be fooled by tiny image changes that a person would never notice. They can also get confused by wide-angle \"fisheye\" lenses that bend the picture. I measure when and why this happens, so that these systems can be made more reliable.",
    forSpecialists:
      "For specialists: adversarial robustness, distribution shift and reliability of object detectors and vision-language models.",
    nextHeading: "Next",
    next:
      "Typographic and scene-text attacks on vision-language models: AI that reads images can be misled by text written in the scene, such as a sign or a note.",
    howIWorkHeading: "How I work",
    howIWork: [
      "Design documents before code. Each study starts with a written plan of the question, method and analysis.",
      "Pre-registered confirmatory experiments. The analysis plan and decision rule are committed as timestamped git commits after any exploratory pilot and before the main run (not an external registry), and pilot results are reported separately.",
      "Separate AI-assisted reviews and reproducible results. Code and papers are checked in separate AI-assisted reviews, every problem found is logged, and the reported numbers can be traced to committed result files.",
    ],
  },

  research: {
    heading: "Research",
    intro: "Three studies of where person detectors fail.",
    studies: [
      {
        id: "fisheye-distortion",
        title: "Does fisheye distortion add adversarial vulnerability beyond smaller apparent size?",
        status: "Preprint (PDF on GitHub), not peer reviewed \u00b7 December 2026",
        question:
          "Are people near the edge of a fisheye image easier to hide from a person detector, and is that only because they look smaller?",
        finding:
          "In a pre-registered test on 772 people, people rendered near the edge of a synthetic fisheye image were slightly more vulnerable to attack on YOLO11n than the same people shrunk to the same size at the centre, so the gap goes beyond the effect of appearing smaller. The edge rendering changes position as well as distortion, so the test does not separate the two.",
        details: [
          "Pre-registered via timestamped git commits after an exploratory pilot, before the confirmatory run (not an external registry).",
        ],
        definition:
          "AUC: the area under a person\u2019s detection-confidence curve over 50 attack steps, which is their average confidence during the attack. Smaller means more vulnerable.",
        limits:
          "Small effect. Synthetic fisheye, one detector (YOLO11n), one white-box digital attack (PGD); not tested on real fisheye cameras.",
        scene: {
          label: "Fisheye distortion",
          headline: "772 people. A small effect.",
          condition:
            "A pre-registered test on YOLO11n: each person rendered near the edge of a synthetic fisheye image, against the same person shrunk to the same size at the centre. The edge versions were slightly easier to attack.",
          limit: "Synthetic fisheye, one detector, one white-box digital attack; not tested on real fisheye cameras.",
          more: "Read the full study",
        },
        figure: {
          chart: "fisheye-auc",
          alt:
            "Two panels. a: histogram of the 772 per-person differences in AUC between a person near the fisheye edge and the same person shrunk to the same size at the centre; most differences sit close to zero and the median, \u22120.0092, is just below zero. b: four estimates with 95% confidence intervals, all below zero: edge vs same size at centre, median \u22120.0092 and confidence-adjusted \u22120.0165; edge vs original size at centre, \u22120.019; same size vs original size at centre, \u22120.0123.",
          caption:
            "772 people. Bars left of zero mean the person near the image edge was easier to attack than the same-size person at the centre. The typical difference is small, and its 95% confidence interval stays below zero.",
          sourceUrl: `${GH}/yolo-reliability-shift-attacks/tree/rapid-comparison-protocol/results_confirmatory/results/confirmatory`,
          sourceLabel: "Data (result files)",
        },
        chartText: {
          panelA: {
            title: "a. Per-person difference, edge vs same size at centre (772 people)",
            xLabel: "AUC at the edge minus AUC at the same size at centre",
            yLabel: "People",
            left: "\u2190 easier to attack at the edge",
            right: "harder to attack at the edge \u2192",
            medianLabel: "Median \u22120.0092",
            note: "Bins of 0.02. The 12 differences beyond \u00b10.4 are counted in the end bars. The shaded band around the median line is its 95% confidence interval, barely wider than the line.",
          },
          panelB: {
            title: "b. Estimates with 95% confidence intervals",
            xLabel: "Difference in AUC (below zero: the first condition is easier to attack)",
            note: "Dark: the two quantities in the pre-registered decision rule. Grey: secondary comparisons.",
            rows: [
              { key: "edgeVsSameSizeMedian", label: "Edge vs same size at centre (median)", reported: "\u22120.0092 [\u22120.0115, \u22120.0052]", primary: true },
              { key: "edgeVsSameSizeIntercept", label: "Edge vs same size at centre, adjusted for clean confidence (regression intercept)", reported: "\u22120.0165 [\u22120.0247, \u22120.0082]", primary: true },
              { key: "edgeVsOriginalMedian", label: "Edge vs original size at centre (median)", reported: "\u22120.019 [\u22120.0256, \u22120.0147]", primary: false },
              { key: "sameSizeVsOriginalMedian", label: "Same size at centre vs original size at centre (median)", reported: "\u22120.0123 [\u22120.0149, \u22120.0082]", primary: false },
            ],
          },
        },
        fullNumbers: {
          caption: "Paired AUC comparisons, 772 people. Holm correction across the three comparisons. Smaller / larger: pairs in which the first condition had the smaller / larger AUC.",
          columns: ["Comparison", "Median difference", "95% CI", "Wilcoxon p (raw)", "Holm p", "Pairs smaller / larger"],
          rows: [
            ["Edge vs same size at centre (primary)", "\u22120.0092", "[\u22120.0115, \u22120.0052]", "2.77e-11", "5.53e-11", "481 / 291"],
            ["Edge vs original size at centre", "\u22120.019", "[\u22120.0256, \u22120.0147]", "2.48e-25", "7.44e-25", "530 / 242"],
            ["Same size at centre vs original size at centre", "\u22120.0123", "[\u22120.0149, \u22120.0082]", "2.25e-08", "2.25e-08", "484 / 288"],
          ],
          note: "Confidence-adjusted regression intercept, edge vs same size at centre: \u22120.0165 (95% CI [\u22120.0247, \u22120.0082]).",
        },
        links: [
          { label: "Paper (PDF)", href: `${GH}/yolo-fisheye-reliability/blob/main/paper/paper.pdf` },
          { label: "Paper and results", href: `${GH}/yolo-fisheye-reliability` },
          { label: "Code", href: `${GH}/yolo-reliability-shift-attacks/tree/rapid-comparison-protocol` },
        ],
      },
      {
        id: "detector-misses",
        title: "Does a person detector know what it misses?",
        status: "Preliminary results (report PDF on GitHub), not peer reviewed \u00b7 3 November 2026",
        question:
          "When image quality drops, does the detector\u2019s confidence warn us that it is missing people?",
        finding:
          "Not reliably. Under the worst of 14 synthetic image changes (JPEG quality 5), YOLO11n\u2019s person recall fell from 65.6% to 5.9%, while precision stayed between 74.7% and 87.3% across all 14 changes. A missed person produces no box, so it leaves no confidence score to check. Across whole images there is a weaker signal: images with lower mean confidence tended to have more misses (Spearman \u22120.706, descriptive only).",
        details: [
          "Recall and precision at confidence \u2265 0.25, matched at IoU \u2265 0.5, on 500 COCO val2017 images.",
          "Image-level association: pooled over 7,498 condition-image observations from 500 source images, mean confidence is associated with the miss rate (Spearman \u22120.706) more strongly than view disagreement is (0.245). Descriptive only; no p-values are reported for pooled image-level statistics.",
          "A white-box PGD attack (\u03b5 = 4/255) removed all person detections in 96 of 96 images; random noise of \u00b18/255 did so in 0 of 96. The attack ran on 100 images, but only the 96 with at least one person detected at confidence \u2265 0.25 before the attack had a detection to remove.",
        ],
        limits:
          "One small model, 500 images (100 for the attack) and no confidence intervals; synthetic fisheye. The attacker was non-adaptive: it was not built to survive simple input changes such as flipping or resizing the image, which partly undid the attack here. An attack designed to survive those changes would likely defeat them.",
        scene: {
          label: "Detector misses",
          headline: "65.6% to 5.9% recall.",
          condition:
            "YOLO11n person recall at confidence \u2265 0.25, matched at IoU \u2265 0.5, on 500 COCO val2017 images: clean, then the worst of 14 synthetic image changes (JPEG quality 5). Precision stayed between 74.7% and 87.3%, and confidence did not reliably warn of missed people.",
          limit: "One small model, 500 images and no confidence intervals.",
          more: "Read the full study",
        },
        figure: {
          chart: "detector-silent",
          alt:
            "Five panels, one per image-change family: blur, noise, low light, JPEG and fisheye. Each plots the mean confidence of correct detections against recall at confidence 0.25 as the change gets stronger. Recall falls while that confidence stays between 0.634 and 0.682; only under the strongest JPEG change does it drop, to 0.494, with recall at 0.059.",
          caption:
            "Recall at confidence \u2265 0.25 against the mean confidence of true positives, one panel per corruption family.",
          sourceUrl: `${GH}/yolo11n-detector-reliability/blob/main/results/table.csv`,
          sourceLabel: "Data (results table)",
        },
        links: [
          { label: "Report (PDF)", href: `${GH}/yolo11n-detector-reliability/blob/main/report/report.pdf` },
          { label: "Code", href: `${GH}/yolo11n-detector-reliability` },
        ],
      },
      {
        id: "rapid-wepdtof",
        title: "Overhead fisheye person detection on real footage: RAPiD vs YOLO11n",
        status: "Research report (PDF on GitHub), not peer reviewed",
        question:
          "On real ceiling-camera video, does a detector built for fisheye lenses find more people than a general one?",
        finding:
          "On this sample, yes. On 200 real WEPDTOF frames, RAPiD reached 54.1% recall against 18.6% for YOLO11n at 1024 px, a paired gain of 35.5 percentage points.",
        details: [
          "Recall at IoU 0.30 and confidence 0.25. Paired 95% interval for the gain: 27.4 to 44.0 percentage points.",
          "Radial pattern, descriptive only: within the 172 frames with estimated lens circles, RAPiD recall at IoU 0.30 was 83.2% in the inner band [0, 0.33) (95% interval 59.1 to 97.0) and 41.7% in the outer band [0.66, 1] (95% interval 30.4 to 59.1).",
        ],
        limits:
          "Overlap with RAPiD\u2019s training footage has not been ruled out. RAPiD\u2019s 95% recall interval runs from 44.4% to 65.6%, so it includes values below 50%: this sample cannot show that RAPiD would find more than half of the people in new clips. One frozen sample, one RAPiD checkpoint, CPU inference. The models differ in training data and architecture, so this cannot isolate the effect of rotation-aware prediction. Scene, person size, pose and occlusion may vary with radial position.",
        scene: {
          label: "Real overhead footage",
          headline: "54.1% vs 18.6% recall.",
          condition:
            "Recall at IoU 0.30 and confidence 0.25 on 200 real WEPDTOF ceiling-camera frames: RAPiD, built for fisheye lenses, against YOLO11n at 1024 px.",
          limit: "Overlap with RAPiD\u2019s training footage has not been ruled out.",
          more: "Read the full study",
        },
        figure: {
          chart: "rapid-recall",
          alt:
            "Two panels of recall in percent with 95% intervals, at IoU 0.30 and confidence 0.25. Panel A, all 200 frames: RAPiD 1024 at 54.1%, YOLO11n 1024 at 18.6%, YOLO11n 640 at 11.3%. Panel B, RAPiD by radial band on 172 frames: inner 83.2%, middle 68.9%, outer 41.7%, each with a wide interval.",
          caption:
            "Recall at confidence 0.25 and IoU 0.30. Points are pooled estimates and bars are 95% clip bootstrap intervals. Panel A uses all 200 frames. Panel B uses the 172-frame radial subset.",
          sourceUrl: `${GH}/yolo-fisheye-reliability/blob/main/report/report.pdf`,
          sourceLabel: "Data (report, Tables 1 and 2)",
        },
        links: [
          { label: "Report (PDF)", href: `${GH}/yolo-fisheye-reliability/blob/main/report/report.pdf` },
          { label: "Code", href: `${GH}/yolo-reliability-shift-attacks/tree/rapid-comparison-protocol` },
        ],
      },
    ] satisfies Study[],
  },

  experience: {
    heading: "Experience",
    roles: [
      {
        org: "Mirador AI Technologies",
        role: "AI/ML Intern",
        place: "Chennai",
        dates: "June 2026 - July 2026",
        kind: "1-month, in-person internship",
        projects: [
          {
            name: "Aircraft detection and tracking",
            text: "Prototyped a 360\u00b0 camera pipeline intended to consolidate feeds from 100+ fixed airfield cameras. Annotated 30,000+ images and fine-tuned YOLO11m with CUDA to detect aircraft and classify airline and model. Reported 89% detection accuracy in system testing across camera angles and partial occlusion.",
          },
          {
            name: "Smart environmental surveillance",
            text: "Built a live-feed system that flags garbage trucks and heavy vehicles near lake and riverbank zones. Annotated 25,000+ images and trained YOLO11, with automated red-flag alerts. Reported 87% detection accuracy in system testing.",
          },
          {
            name: "Crowd monitoring and headcount",
            text: "Built an ROI-based, real-time headcount system for fire-evacuation scenarios with Python and OpenCV, adapting pretrained YOLO11m for live monitoring without a custom dataset. Reported 92% detection accuracy in system evaluation.",
          },
        ],
      },
    ],
  },

  education: {
    heading: "Education",
    entries: [{ degree: "B.Tech CSE", school: "VIT Vellore", dates: "2024-2028" }],
  },

  projects: {
    heading: "Projects",
    cards: [
      {
        name: "Prepline",
        line: "Measures how well a university computer science syllabus covers the topics companies ask about in technical interviews, and lists the gaps to prepare for.",
        image: {
          src: "/projects/prepline-overview.png",
          alt: "Prepline dashboard, overview page in the dark theme: a composite alignment score for one company's interview topics against one university syllabus, marked provisional and medium confidence, with the data behind it and a ranked list of priority gaps.",
          sourceUrl: `${GH}/Prepline/blob/main/dashboard/screenshots/7-overview-dark.png`,
        },
        summary:
          "Measures how well a university computer science syllabus covers the topics companies ask about in technical interviews, and lists the gaps to prepare for. It maps syllabus PDFs and public interview write-ups onto a taxonomy of 83 topics with local MiniLM embeddings; the topic matcher is checked against 247 gold-labelled items.",
        note: "A diagnostic tool, not a guarantee of interview outcomes.",
        stack: ["Python", "FastAPI", "MiniLM embeddings"],
        href: `${GH}/Prepline`,
      },
      {
        name: "Parsley",
        line: "Turns plain-English instructions into code in a small, formally specified language, and checks its own output instead of asking you to trust it.",
        terminal: {
          lines: [
            "PARSLEY: real pipeline demonstration (scripted clarification replies)",
            "",
            "> make a variable called score and set it to 10",
            "  decision: ACCEPT; status: ok",
            "  I understood: create variable score with value 10.",
            "  MiniLang: LET score = 10;",
            "  V1: create variable score with value 10. | V2 pass | V3 pass",
            "",
            "> print scroe",
            "  decision: CLARIFY; status: needs_clarification",
            "  question: Did you mean the variable score?",
            "  scripted reply: yes",
            "  decision: ACCEPT; status: ok",
            "  I understood: print score.",
            "  MiniLang: PRINT score;",
          ],
          caption: "Excerpt from the repo's demo transcript (docs/demo-transcript.txt).",
          sourceUrl: `${GH}/parsley/blob/main/docs/demo-transcript.txt`,
        },
        summary:
          "Turns plain-English instructions into code in a small, formally specified language, and checks its own output instead of asking you to trust it. On frozen held-out inputs: exact match on 104 of 118 cases (88.1%), and no crashes across 168 inputs.",
        stack: ["Python", "Compiler design"],
        href: `${GH}/parsley`,
      },
      {
        name: "ResQLink",
        line: "A database system that matches emergency requests to available resources during floods and cyclones, and re-matches only the affected requests when supplies change.",
        image: {
          src: "/projects/resqlink-dashboard.png",
          alt: "ResQLink operations dashboard, dark theme, coordinator view: counts of open requests, available resources, active reservations and fulfilled requests read live from PostgreSQL, bars of request status and resource availability, and a list of recent audit log entries.",
          sourceUrl: `${GH}/ResQlink`,
        },
        summary:
          "A database system that matches emergency requests to available resources during floods and cyclones, and re-matches only the affected requests when supplies change. Lease-based reservations prevent the same resource from being allocated twice.",
        stack: ["PostgreSQL", "PostGIS", "FastAPI", "React"],
        href: `${GH}/ResQlink`,
      },
      {
        name: "Drip Script",
        line: "A vision-based wardrobe and outfit recommender.",
        summary:
          "A vision-based wardrobe and outfit recommender. It tags clothing photos by merging a pretrained clothing classifier with BLIP captions, then ranks outfits by style and occasion using FashionCLIP embeddings and colour harmony. Perceptual hashing catches duplicate photos.",
        role: "Team project. My part: the image-tagging and outfit-scoring backend and the 229 tests that cover it.",
        stack: ["Python", "BLIP", "FashionCLIP"],
        href: "https://github.com/Shaurr0/DripScript",
      },
      {
        name: "DataDignity",
        line: "A prototype zero-knowledge digital estate plan.",
        image: {
          src: "/projects/datadignity-inactivity.png",
          alt: "DataDignity dashboard, light theme, with a slight warm tone: an inactivity switch counting 88.0 days until the protocol fires, with warnings on days 60, 75 and 85 and the protocol on day 90.",
          sourceUrl: `${GH}/data`,
        },
        summary:
          "A prototype zero-knowledge digital estate plan. Assets are encrypted in the browser, and the server only ever sees ciphertext and wrapped keys. The threat model, key lifecycle and inactivity state machine were specified before the code.",
        note: "Prototype, not security-audited.",
        stack: ["Web Crypto API", "JavaScript"],
        href: `${GH}/data`,
      },
    ],
    otherHeading: "Other projects",
    other: [
      { label: "Office Resource Predictor: estimates daily office energy and water use, trained on synthetic data", href: `${GH}/office-resource-predictor` },
      { label: "DevMatch AI: competition teammate finder", href: `${GH}/teammate-finder` },
      { label: "Momentum: productivity tracking dashboard", href: `${GH}/momentum` },
    ] satisfies Link[],
  },

  skills: {
    heading: "Skills",
    groups: [
      { name: "AI security", items: ["Adversarial machine learning", "PGD attacks", "Robustness evaluation", "Calibration", "Statistical testing"] },
      { name: "ML and vision", items: ["PyTorch", "YOLO11", "CUDA", "OpenCV", "Object detection and tracking", "CVAT", "Model evaluation"] },
      { name: "NLP and compilers", items: ["MiniLM embeddings", "Vision-language models (BLIP, CLIP)", "Semantic matching", "Compiler design"] },
      { name: "Languages", items: ["Python", "C", "C++", "Java", "SQL"] },
      { name: "Backend and data", items: ["FastAPI", "Flask", "Node.js", "PostgreSQL", "PostGIS", "Prisma", "SQLAlchemy", "REST APIs", "JWT"] },
      { name: "Tools", items: ["Git", "GitHub", "Docker", "React"] },
    ],
  },

  contact: {
    heading: "Contact",
    line: "Questions about my research? Email me.",
    email: "ashwinlakshminarasimhan46@gmail.com",
    links: [
      { label: "Email", href: "mailto:ashwinlakshminarasimhan46@gmail.com" },
      { label: "LinkedIn", href: "https://www.linkedin.com/in/ashwin0024/" },
      { label: "GitHub", href: GH },
    ] satisfies Link[],
  },

  notFound: {
    heading: "Nothing here",
    body: "This page does not exist.",
    back: "Back to the home page",
  },
} as const;
