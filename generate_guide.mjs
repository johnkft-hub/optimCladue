import {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  HeadingLevel, AlignmentType, BorderStyle, WidthType, ShadingType,
  VerticalAlign, Header, Footer, PageNumber, LevelFormat,
} from "docx";
import { writeFileSync } from "fs";

// ── 색상 팔레트 ───────────────────────────────────────────────────────────────
const COLOR = {
  primary:   "1F4E79",   // 진한 파랑
  accent:    "2E75B6",   // 중간 파랑
  light:     "D6E4F0",   // 연한 파랑 배경
  phase:     "E8F4FD",   // PHASE 배경
  codeBg:    "F2F2F2",   // 코드 배경
  rowAlt:    "EEF5FB",   // 테이블 짝수행
  white:     "FFFFFF",
  text:      "1A1A1A",
  muted:     "555555",
  divider:   "2E75B6",
};

const PAGE_W  = 12240;   // US Letter 가로 DXA
const PAGE_H  = 15840;   // US Letter 세로 DXA
const MARGIN  = 1080;    // 0.75 inch
const CONT_W  = PAGE_W - MARGIN * 2;  // 10080 DXA

// ── 공통 헬퍼 ─────────────────────────────────────────────────────────────────
const border1 = (color = COLOR.accent) => ({
  style: BorderStyle.SINGLE, size: 1, color,
});
const allBorders = (color = COLOR.accent) => ({
  top: border1(color), bottom: border1(color),
  left: border1(color), right: border1(color),
});
const noBorder = () => ({
  style: BorderStyle.NONE, size: 0, color: "FFFFFF",
});
const allNone = () => ({
  top: noBorder(), bottom: noBorder(),
  left: noBorder(), right: noBorder(),
});

function divider() {
  return new Paragraph({
    spacing: { before: 80, after: 80 },
    border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: COLOR.divider } },
    children: [],
  });
}

function spacer(before = 120, after = 120) {
  return new Paragraph({ spacing: { before, after }, children: [] });
}

// ── 코드 블록 (회색 배경 단락) ────────────────────────────────────────────────
function codeBlock(lines) {
  return lines.map((line, i) => new Paragraph({
    spacing: { before: i === 0 ? 80 : 0, after: i === lines.length - 1 ? 80 : 0, line: 240 },
    shading: { fill: COLOR.codeBg, type: ShadingType.CLEAR },
    indent: { left: 360, right: 360 },
    children: [new TextRun({ text: line || " ", font: "Courier New", size: 18, color: "1A1A1A" })],
  }));
}

// ── PHASE 배지 단락 ───────────────────────────────────────────────────────────
function phaseBadge(text) {
  return new Paragraph({
    spacing: { before: 240, after: 80 },
    shading: { fill: COLOR.primary, type: ShadingType.CLEAR },
    indent: { left: 0 },
    children: [
      new TextRun({ text: "  " + text + "  ", bold: true, size: 26, color: "FFFFFF", font: "Arial" }),
    ],
  });
}

// ── 글머리 항목 ───────────────────────────────────────────────────────────────
function bullet(text, indent = 360) {
  return new Paragraph({
    spacing: { before: 40, after: 40 },
    indent: { left: indent, hanging: 240 },
    children: [
      new TextRun({ text: "•  ", color: COLOR.accent, bold: true, font: "Arial", size: 20 }),
      new TextRun({ text, font: "Arial", size: 20, color: COLOR.text }),
    ],
  });
}

function bulletCode(label, desc, indent = 360) {
  return new Paragraph({
    spacing: { before: 40, after: 40 },
    indent: { left: indent, hanging: 240 },
    children: [
      new TextRun({ text: "•  ", color: COLOR.accent, bold: true, font: "Arial", size: 20 }),
      new TextRun({ text: label, font: "Courier New", size: 20, color: "C7254E" }),
      new TextRun({ text: desc ? "  — " + desc : "", font: "Arial", size: 20, color: COLOR.muted }),
    ],
  });
}

// ── 번호 항목 ─────────────────────────────────────────────────────────────────
function numbered(num, text) {
  return new Paragraph({
    spacing: { before: 40, after: 40 },
    indent: { left: 480, hanging: 360 },
    children: [
      new TextRun({ text: `${num}.  `, color: COLOR.accent, bold: true, font: "Arial", size: 20 }),
      new TextRun({ text, font: "Arial", size: 20, color: COLOR.text }),
    ],
  });
}

// ── 흐름 화살표 단락 ─────────────────────────────────────────────────────────
function flowStep(steps) {
  const runs = [];
  steps.forEach((s, i) => {
    runs.push(new TextRun({ text: s.text, font: "Arial", size: 19, color: s.highlight ? COLOR.primary : COLOR.text, bold: !!s.highlight }));
    if (i < steps.length - 1)
      runs.push(new TextRun({ text: "  →  ", color: COLOR.accent, bold: true, font: "Arial", size: 19 }));
  });
  return new Paragraph({
    spacing: { before: 80, after: 80 },
    shading: { fill: COLOR.phase, type: ShadingType.CLEAR },
    indent: { left: 200, right: 200 },
    children: runs,
  });
}

// ── 요약 표 ───────────────────────────────────────────────────────────────────
function summaryTable() {
  const headers = ["단계", "작업", "담당", "빈도"];
  const widths  = [800, 3800, 2000, 2480];   // 합계 9080 (CONT_W - 1000 여백)

  const rows_data = [
    ["1", "setup_claude.py 실행", "개발자", "프로젝트당 1회"],
    ["2", "CLAUDE.md 실제 내용 작성", "개발자", "초기 + 규칙 변경 시"],
    ["3", "settings.json 권한 조정", "개발자", "필요 시"],
    ["4", "settings.local.json API키 입력", "개발자 (개인)", "PC 환경 바뀔 때"],
    ["5", "Git 커밋 (팀 공유 파일만)", "개발자", "설정 변경 시"],
    ["6", "Claude Code 재시작", "개발자", "설정 변경 후"],
    ["7", "코드 편집 → 린트 훅 자동 실행", "자동", "파일 저장마다"],
    ["8", "위험 명령 차단 훅", "자동", "해당 명령 실행 시"],
  ];

  const totalW = widths.reduce((a, b) => a + b, 0);

  const makeCell = (text, w, isHeader = false, isAuto = false) =>
    new TableCell({
      width: { size: w, type: WidthType.DXA },
      borders: allBorders("AAAAAA"),
      shading: { fill: isHeader ? COLOR.primary : isAuto ? "E8F4E8" : COLOR.white, type: ShadingType.CLEAR },
      margins: { top: 80, bottom: 80, left: 140, right: 140 },
      verticalAlign: VerticalAlign.CENTER,
      children: [new Paragraph({
        alignment: AlignmentType.LEFT,
        children: [new TextRun({
          text,
          font: isHeader ? "Arial" : "Arial",
          size: isHeader ? 20 : 19,
          bold: isHeader,
          color: isHeader ? "FFFFFF" : COLOR.text,
        })],
      })],
    });

  const headerRow = new TableRow({
    tableHeader: true,
    children: headers.map((h, i) => makeCell(h, widths[i], true)),
  });

  const dataRows = rows_data.map((row, ri) => {
    const isAuto = row[2] === "자동";
    const fill = isAuto ? "E8F4E8" : ri % 2 === 0 ? COLOR.white : COLOR.rowAlt;
    return new TableRow({
      children: row.map((cell, ci) =>
        new TableCell({
          width: { size: widths[ci], type: WidthType.DXA },
          borders: allBorders("CCCCCC"),
          shading: { fill, type: ShadingType.CLEAR },
          margins: { top: 80, bottom: 80, left: 140, right: 140 },
          verticalAlign: VerticalAlign.CENTER,
          children: [new Paragraph({
            alignment: AlignmentType.LEFT,
            children: [new TextRun({
              text: cell,
              font: ci === 1 || ci === 2 || ci === 3 ? "Arial" : "Arial",
              size: 19,
              color: isAuto && ci === 2 ? "2D7A27" : COLOR.text,
              bold: isAuto && ci === 2,
            })],
          })],
        })
      ),
    });
  });

  return new Table({
    width: { size: totalW, type: WidthType.DXA },
    columnWidths: widths,
    rows: [headerRow, ...dataRows],
  });
}

// ── 인자 설명 테이블 ──────────────────────────────────────────────────────────
function argTable() {
  const widths = [2200, 2000, 2880];
  const headers = ["인자", "생략 시 동작", "설명"];
  const data = [
    ["--type", "메뉴 출력 후 선택", "프로젝트 타입 지정"],
    ["--path", "현재 디렉토리", "설정 파일을 생성할 경로"],
    ["--name", "폴더명 자동 사용", "CLAUDE.md 문서 제목"],
    ["--overwrite", "기존 파일 건너뜀 (안전)", "기존 파일 덮어쓰기 허용"],
  ];
  const totalW = widths.reduce((a, b) => a + b, 0);

  const makeCell = (text, w, isHeader = false, isCode = false) =>
    new TableCell({
      width: { size: w, type: WidthType.DXA },
      borders: allBorders("BBBBBB"),
      shading: { fill: isHeader ? COLOR.accent : COLOR.white, type: ShadingType.CLEAR },
      margins: { top: 60, bottom: 60, left: 120, right: 120 },
      children: [new Paragraph({
        children: [new TextRun({
          text,
          font: isCode ? "Courier New" : "Arial",
          size: isHeader ? 19 : 18,
          bold: isHeader,
          color: isHeader ? "FFFFFF" : isCode ? "C7254E" : COLOR.text,
        })],
      })],
    });

  const headerRow = new TableRow({
    tableHeader: true,
    children: headers.map((h, i) => makeCell(h, widths[i], true)),
  });
  const dataRows = data.map((row, ri) =>
    new TableRow({
      children: row.map((cell, ci) =>
        new TableCell({
          width: { size: widths[ci], type: WidthType.DXA },
          borders: allBorders("CCCCCC"),
          shading: { fill: ri % 2 === 0 ? COLOR.white : COLOR.rowAlt, type: ShadingType.CLEAR },
          margins: { top: 60, bottom: 60, left: 120, right: 120 },
          children: [new Paragraph({
            children: [new TextRun({
              text: cell,
              font: ci === 0 ? "Courier New" : "Arial",
              size: 18,
              color: ci === 0 ? "C7254E" : COLOR.text,
            })],
          })],
        })
      ),
    })
  );

  return new Table({
    width: { size: totalW, type: WidthType.DXA },
    columnWidths: widths,
    rows: [headerRow, ...dataRows],
  });
}

// ── 파일 구조 테이블 ──────────────────────────────────────────────────────────
function fileTable() {
  const widths = [2800, 1400, 4880];
  const headers = ["파일", "Git 공유", "역할"];
  const data = [
    ["CLAUDE.md", "O (커밋)", "Claude가 세션 시작 시 자동으로 읽는 프로젝트 컨텍스트"],
    [".gitignore", "O (커밋)", "settings.local.json 자동 제외"],
    [".claude/settings.json", "O (커밋)", "모델·권한·훅 팀 공유 설정"],
    [".claude/settings.local.json", "X (제외)", "개인 API키·로컬 권한 — Git 올리지 않음"],
    [".claude/hooks/lint-check.sh", "O (커밋)", "파일 편집 후 자동 린트 실행"],
    [".claude/hooks/validate-npm.sh", "O (커밋)", "위험 npm 명령 실행 전 차단"],
  ];
  const totalW = widths.reduce((a, b) => a + b, 0);

  const headerRow = new TableRow({
    tableHeader: true,
    children: headers.map((h, i) => new TableCell({
      width: { size: widths[i], type: WidthType.DXA },
      borders: allBorders("AAAAAA"),
      shading: { fill: COLOR.primary, type: ShadingType.CLEAR },
      margins: { top: 80, bottom: 80, left: 140, right: 140 },
      children: [new Paragraph({ children: [new TextRun({ text: h, bold: true, size: 20, color: "FFFFFF", font: "Arial" })] })],
    })),
  });

  const dataRows = data.map((row, ri) => {
    const isPrivate = row[1] === "X (제외)";
    return new TableRow({
      children: row.map((cell, ci) => new TableCell({
        width: { size: widths[ci], type: WidthType.DXA },
        borders: allBorders("CCCCCC"),
        shading: { fill: isPrivate ? "FFF3CD" : ri % 2 === 0 ? COLOR.white : COLOR.rowAlt, type: ShadingType.CLEAR },
        margins: { top: 80, bottom: 80, left: 140, right: 140 },
        children: [new Paragraph({
          children: [new TextRun({
            text: cell,
            font: ci === 0 ? "Courier New" : "Arial",
            size: ci === 0 ? 17 : 19,
            color: ci === 1 ? (isPrivate ? "C0392B" : "27AE60") : COLOR.text,
            bold: ci === 1,
          })],
        })],
      })),
    });
  });

  return new Table({
    width: { size: totalW, type: WidthType.DXA },
    columnWidths: widths,
    rows: [headerRow, ...dataRows],
  });
}

// ── 우선순위 테이블 ───────────────────────────────────────────────────────────
function priorityTable() {
  const widths = [800, 3000, 2800, 2480];
  const headers = ["순위", "파일", "적용 범위", "Git 공유"];
  const data = [
    ["1위", "조직 MDM 정책", "조직 전체", "변경불가"],
    ["2위", "settings.local.json", "내 PC에서만", "X"],
    ["3위", ".claude/settings.json", "팀 전체 공통", "O"],
    ["4위", "~/.claude/settings.json", "내 모든 프로젝트", "개인용"],
  ];
  const totalW = widths.reduce((a, b) => a + b, 0);

  const headerRow = new TableRow({
    tableHeader: true,
    children: headers.map((h, i) => new TableCell({
      width: { size: widths[i], type: WidthType.DXA },
      borders: allBorders("AAAAAA"),
      shading: { fill: COLOR.accent, type: ShadingType.CLEAR },
      margins: { top: 60, bottom: 60, left: 120, right: 120 },
      children: [new Paragraph({ children: [new TextRun({ text: h, bold: true, size: 19, color: "FFFFFF", font: "Arial" })] })],
    })),
  });

  const dataRows = data.map((row, ri) => new TableRow({
    children: row.map((cell, ci) => new TableCell({
      width: { size: widths[ci], type: WidthType.DXA },
      borders: allBorders("CCCCCC"),
      shading: { fill: ri % 2 === 0 ? COLOR.white : COLOR.rowAlt, type: ShadingType.CLEAR },
      margins: { top: 60, bottom: 60, left: 120, right: 120 },
      children: [new Paragraph({
        children: [new TextRun({
          text: cell,
          font: ci === 1 ? "Courier New" : "Arial",
          size: 18,
          color: COLOR.text,
        })],
      })],
    })),
  }));

  return new Table({
    width: { size: totalW, type: WidthType.DXA },
    columnWidths: widths,
    rows: [headerRow, ...dataRows],
  });
}

// ── 훅 흐름 설명 단락들 ───────────────────────────────────────────────────────
function hookFlow(title, steps) {
  return [
    new Paragraph({
      spacing: { before: 120, after: 60 },
      children: [new TextRun({ text: title, bold: true, size: 20, color: COLOR.primary, font: "Arial" })],
    }),
    new Paragraph({
      spacing: { before: 40, after: 120 },
      shading: { fill: COLOR.phase, type: ShadingType.CLEAR },
      indent: { left: 200, right: 200 },
      children: steps.flatMap((s, i) => {
        const runs = [new TextRun({ text: s, font: "Arial", size: 18, color: COLOR.text })];
        if (i < steps.length - 1)
          runs.push(new TextRun({ text: " → ", color: COLOR.accent, bold: true, font: "Arial", size: 18 }));
        return runs;
      }),
    }),
  ];
}

// ── 문서 조립 ─────────────────────────────────────────────────────────────────
const doc = new Document({
  styles: {
    default: {
      document: { run: { font: "Arial", size: 20, color: COLOR.text } },
    },
    paragraphStyles: [
      {
        id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { size: 36, bold: true, font: "Arial", color: COLOR.primary },
        paragraph: { spacing: { before: 320, after: 160 }, outlineLevel: 0 },
      },
      {
        id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { size: 26, bold: true, font: "Arial", color: COLOR.accent },
        paragraph: { spacing: { before: 240, after: 120 }, outlineLevel: 1 },
      },
      {
        id: "Heading3", name: "Heading 3", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { size: 22, bold: true, font: "Arial", color: "333333" },
        paragraph: { spacing: { before: 180, after: 80 }, outlineLevel: 2 },
      },
    ],
  },

  sections: [{
    properties: {
      page: {
        size: { width: PAGE_W, height: PAGE_H },
        margin: { top: MARGIN, right: MARGIN, bottom: MARGIN, left: MARGIN },
      },
    },

    headers: {
      default: new Header({
        children: [
          new Paragraph({
            alignment: AlignmentType.RIGHT,
            border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: COLOR.accent } },
            spacing: { after: 80 },
            children: [
              new TextRun({ text: "setup_claude.py 워크플로우 가이드", font: "Arial", size: 16, color: COLOR.muted }),
            ],
          }),
        ],
      }),
    },

    footers: {
      default: new Footer({
        children: [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            border: { top: { style: BorderStyle.SINGLE, size: 4, color: COLOR.accent } },
            spacing: { before: 80 },
            children: [
              new TextRun({ text: "Claude Code 프로젝트 최적화 설정 가이드  |  ", font: "Arial", size: 16, color: COLOR.muted }),
              new TextRun({ children: [PageNumber.CURRENT], font: "Arial", size: 16, color: COLOR.accent }),
              new TextRun({ text: " / ", font: "Arial", size: 16, color: COLOR.muted }),
              new TextRun({ children: [PageNumber.TOTAL_PAGES], font: "Arial", size: 16, color: COLOR.muted }),
            ],
          }),
        ],
      }),
    },

    children: [
      // ── 표지 타이틀 ───────────────────────────────────────────────────────
      new Paragraph({
        spacing: { before: 400, after: 80 },
        children: [
          new TextRun({ text: "setup_claude.py", font: "Courier New", size: 52, bold: true, color: COLOR.primary }),
        ],
      }),
      new Paragraph({
        spacing: { before: 0, after: 80 },
        children: [
          new TextRun({ text: "워크플로우 완전 가이드", font: "Arial", size: 44, bold: true, color: COLOR.primary }),
        ],
      }),
      new Paragraph({
        spacing: { before: 40, after: 320 },
        children: [
          new TextRun({ text: "Claude Code 프로젝트별 최적화 설정 자동화 도구", font: "Arial", size: 22, color: COLOR.muted }),
        ],
      }),
      divider(),

      // ── 전체 워크플로우 개요 ─────────────────────────────────────────────
      spacer(200, 80),
      new Paragraph({
        heading: HeadingLevel.HEADING_1,
        children: [new TextRun("전체 워크플로우 개요")],
      }),
      new Paragraph({
        spacing: { before: 80, after: 120 },
        children: [new TextRun({ text: "새 프로젝트를 시작할 때 아래 5단계 흐름을 따릅니다. 1단계(도구 실행)는 프로젝트당 한 번만 수행하며, 이후 린트와 차단 훅은 자동으로 동작합니다.", font: "Arial", size: 20, color: COLOR.text })],
      }),
      flowStep([
        { text: "① 새 프로젝트", highlight: true },
        { text: "② setup_claude.py 실행 (1회)", highlight: true },
        { text: "③ 파일 커스터마이징" },
        { text: "④ Git 커밋" },
        { text: "⑤ Claude Code 재시작" },
        { text: "⑥ 개발 반복", highlight: true },
      ]),
      spacer(80, 80),
      new Paragraph({
        spacing: { before: 40, after: 40 },
        shading: { fill: COLOR.phase, type: ShadingType.CLEAR },
        indent: { left: 200, right: 200 },
        children: [
          new TextRun({ text: "핵심 원칙: ", bold: true, font: "Arial", size: 20, color: COLOR.primary }),
          new TextRun({ text: '"1회 실행 → 파일 커스터마이징 → Git 공유" ', font: "Arial", size: 20, color: COLOR.text }),
          new TextRun({ text: "이후 훅은 자동 동작", font: "Arial", size: 20, color: COLOR.muted }),
        ],
      }),
      spacer(120),
      divider(),

      // ── PHASE 1 ───────────────────────────────────────────────────────────
      phaseBadge("PHASE 1 — 설정 생성 (프로젝트당 1회)"),

      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        children: [new TextRun("시나리오 A: 프로젝트 타입을 알 때 (자동화)")],
      }),
      new Paragraph({
        spacing: { before: 40, after: 80 },
        children: [new TextRun({ text: "타입을 미리 알고 있다면 인자를 직접 지정해 한 번에 실행합니다.", font: "Arial", size: 20, color: COLOR.text })],
      }),
      ...codeBlock([
        "# Node.js 프로젝트",
        'python setup_claude.py --type nodejs --name "MyAPI"',
        "",
        "# Python 프로젝트 (다른 경로 지정)",
        'python setup_claude.py --type python --path D:/projects/my-fastapi --name "MyFastAPI"',
        "",
        "# React 프로젝트 (기존 파일 덮어쓰기)",
        "python setup_claude.py --type react --overwrite",
      ]),
      spacer(100, 60),

      new Paragraph({
        heading: HeadingLevel.HEADING_3,
        children: [new TextRun("인자 상세 설명")],
      }),
      argTable(),
      spacer(120, 80),

      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        children: [new TextRun("시나리오 B: 타입을 모를 때 (인터랙티브 메뉴)")],
      }),
      new Paragraph({
        spacing: { before: 40, after: 80 },
        children: [new TextRun({ text: "인자 없이 실행하면 메뉴가 표시됩니다. 숫자 하나만 입력하면 이후 과정이 자동 실행됩니다.", font: "Arial", size: 20, color: COLOR.text })],
      }),
      ...codeBlock([
        "python setup_claude.py",
        "",
        "  Claude Code 프로젝트 타입을 선택하세요:",
        "",
        "  1. nodejs     — Node.js + TypeScript API 서버",
        "  2. python     — Python 애플리케이션 (FastAPI / Django / Flask)",
        "  3. react      — React / Next.js 프론트엔드",
        "  4. fullstack  — Full-Stack (Node.js 백엔드 + React 프론트엔드)",
        "  5. ml         — 머신러닝 / 데이터 사이언스 (Python)",
        "  6. generic    — 범용 (언어 무관)",
        "",
        "  번호 입력 (1-6): _",
      ]),
      spacer(120),
      divider(),

      // ── PHASE 2 ───────────────────────────────────────────────────────────
      phaseBadge("PHASE 2 — 생성 결과 이해"),

      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        children: [new TextRun("생성되는 파일과 역할")],
      }),
      new Paragraph({
        spacing: { before: 40, after: 100 },
        children: [new TextRun({ text: "스크립트 실행 후 아래 파일들이 자동으로 생성됩니다. 각 파일의 역할과 Git 공유 여부를 확인하세요.", font: "Arial", size: 20, color: COLOR.text })],
      }),
      fileTable(),
      spacer(120, 80),

      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        children: [new TextRun("설정 우선순위 (높은 순)")],
      }),
      new Paragraph({
        spacing: { before: 40, after: 100 },
        children: [new TextRun({ text: "여러 설정 파일이 존재할 때 우선순위가 높은 파일이 낮은 파일을 덮어씁니다.", font: "Arial", size: 20, color: COLOR.text })],
      }),
      priorityTable(),
      spacer(120),
      divider(),

      // ── PHASE 3 ───────────────────────────────────────────────────────────
      phaseBadge("PHASE 3 — 커스터마이징"),

      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        children: [new TextRun("3-1. CLAUDE.md 수정 (필수)")],
      }),
      new Paragraph({
        spacing: { before: 40, after: 80 },
        children: [
          new TextRun({ text: "CLAUDE.md는 Claude가 세션 시작 시 자동으로 읽는 파일입니다. ", font: "Arial", size: 20 }),
          new TextRun({ text: "팀 규칙·기술 스택·명령어를 여기에 작성해두면 매 대화마다 반복 설명이 불필요합니다.", font: "Arial", size: 20, color: COLOR.muted }),
        ],
      }),
      bullet("프로젝트 개요와 기술 스택 실제 내용으로 교체"),
      bullet("팀 코딩 규칙 (브랜치 전략, 커밋 메시지 형식 등) 추가"),
      bullet("자주 쓰는 빌드·테스트 명령 정확히 기재"),
      bullet("보안 주의사항 (.env 파일 경로 등) 명시"),
      spacer(80),

      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        children: [new TextRun("3-2. settings.json 권한 조정")],
      }),
      new Paragraph({
        spacing: { before: 40, after: 80 },
        children: [new TextRun({ text: "allow 목록에는 Claude가 자동 승인 없이 실행할 수 있는 명령을, deny에는 절대 실행하면 안 되는 명령을 지정합니다.", font: "Arial", size: 20, color: COLOR.text })],
      }),
      ...codeBlock([
        '"permissions": {',
        '  "allow": [',
        '    "Bash(npm run *)",       // npm 스크립트 전체 허용',
        '    "Bash(git commit *)",    // 커밋 허용',
        '    "Read(./src/**)"         // src 폴더 읽기만 허용',
        '  ],',
        '  "deny": [',
        '    "Read(.env)",            // .env 파일 읽기 차단 (보안)',
        '    "Bash(rm -rf *)",        // 삭제 명령 차단',
        '    "Bash(git push --force *)" // 강제 푸시 차단',
        '  ],',
        '  "defaultMode": "acceptEdits" // 파일 편집 자동 승인',
        '}',
      ]),
      spacer(80),
      new Paragraph({
        spacing: { before: 40, after: 80 },
        shading: { fill: "FFF9E6", type: ShadingType.CLEAR },
        indent: { left: 200, right: 200 },
        children: [
          new TextRun({ text: "TIP: ", bold: true, font: "Arial", size: 19, color: "B8860B" }),
          new TextRun({ text: 'defaultMode: "acceptEdits" 를 설정하면 파일 편집 시 반복 승인 팝업이 사라집니다. 신뢰하는 개인 프로젝트에 권장합니다.', font: "Arial", size: 19, color: COLOR.text }),
        ],
      }),
      spacer(80),

      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        children: [new TextRun("3-3. settings.local.json — 개인 환경 설정")],
      }),
      new Paragraph({
        spacing: { before: 40, after: 80 },
        children: [new TextRun({ text: "이 파일은 .gitignore로 보호되어 Git에 올라가지 않습니다. 개인 API 키와 로컬 환경에서만 필요한 권한을 입력합니다.", font: "Arial", size: 20, color: COLOR.text })],
      }),
      ...codeBlock([
        '{',
        '  "permissions": {',
        '    "allow": ["Bash(docker *)", "Bash(docker-compose *)"]',
        '  },',
        '  "env": {',
        '    "LOCAL_API_KEY": "sk-xxxx...실제_키_입력",',
        '    "DEBUG": "true"',
        '  }',
        '}',
      ]),
      spacer(120),
      divider(),

      // ── PHASE 4 ───────────────────────────────────────────────────────────
      phaseBadge("PHASE 4 — Git 커밋 (팀 공유)"),

      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        children: [new TextRun("커밋해야 할 파일 vs 올리면 안 되는 파일")],
      }),
      spacer(60, 40),

      new Paragraph({
        spacing: { before: 40, after: 40 },
        children: [new TextRun({ text: "커밋 O  — 팀원 모두가 동일한 설정을 공유", bold: true, font: "Arial", size: 20, color: "27AE60" })],
      }),
      ...codeBlock([
        "git add CLAUDE.md",
        "git add .claude/settings.json",
        "git add .claude/hooks/lint-check.sh",
        "git add .claude/hooks/validate-npm.sh",
        'git commit -m "chore: add Claude Code project settings"',
      ]),
      spacer(80, 40),

      new Paragraph({
        spacing: { before: 40, after: 40 },
        children: [new TextRun({ text: "커밋 X  — .gitignore가 자동으로 차단", bold: true, font: "Arial", size: 20, color: "C0392B" })],
      }),
      bulletCode(".claude/settings.local.json", "개인 API 키, 로컬 전용 설정"),
      bulletCode(".env", "데이터베이스 비밀번호, 외부 서비스 시크릿"),
      spacer(120),
      divider(),

      // ── PHASE 5 ───────────────────────────────────────────────────────────
      phaseBadge("PHASE 5 — 개발 중 자동 워크플로우"),

      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        children: [new TextRun("훅(Hook) 자동 동작 흐름")],
      }),
      new Paragraph({
        spacing: { before: 40, after: 100 },
        children: [new TextRun({ text: "설정 완료 후 개발 중에는 두 가지 훅이 자동으로 동작합니다. 개발자가 별도로 신경 쓸 필요 없습니다.", font: "Arial", size: 20, color: COLOR.text })],
      }),

      ...hookFlow("훅 1 — 린트 자동 검사 (PostToolUse)", [
        "파일 편집", "PostToolUse 훅 발동", "lint-check.sh 실행",
        "변경 파일만 추출", "ESLint + 타입 검사", "오류 → Claude 전달", "자동 수정 제안",
      ]),

      ...hookFlow("훅 2 — 위험 명령 차단 (PreToolUse)", [
        "npm 명령 시도", "validate-npm.sh 실행",
        '"npm publish" 감지 → 차단(exit 1)',
        "일반 명령 → 통과(exit 0)",
      ]),

      spacer(100, 60),
      new Paragraph({
        spacing: { before: 40, after: 40 },
        shading: { fill: "E8F4E8", type: ShadingType.CLEAR },
        indent: { left: 200, right: 200 },
        children: [
          new TextRun({ text: "차단 대상 명령: ", bold: true, font: "Arial", size: 19, color: "27AE60" }),
          new TextRun({ text: "npm publish  /  npm deprecate  /  npm unpublish  /  npx --yes serve", font: "Courier New", size: 18, color: "C7254E" }),
        ],
      }),
      spacer(120),
      divider(),

      // ── 요약표 ────────────────────────────────────────────────────────────
      phaseBadge("전체 워크플로우 요약"),
      spacer(80, 80),
      summaryTable(),
      spacer(120),
      divider(),

      // ── 치트시트 ─────────────────────────────────────────────────────────
      new Paragraph({
        heading: HeadingLevel.HEADING_1,
        spacing: { before: 200 },
        children: [new TextRun("자주 쓰는 명령 치트시트")],
      }),
      new Paragraph({
        spacing: { before: 40, after: 100 },
        children: [new TextRun({ text: "아래 명령들을 복사해 바로 사용하세요.", font: "Arial", size: 20, color: COLOR.text })],
      }),
      ...codeBlock([
        "# 새 프로젝트 빠른 시작 (인터랙티브)",
        "python D:/17_my_project/optimCladue/setup_claude.py",
        "",
        "# 타입 지정해서 바로 생성",
        'python setup_claude.py --type python --path . --name "MyProject"',
        'python setup_claude.py --type nodejs --name "MyAPI"',
        'python setup_claude.py --type react  --name "MyApp"',
        "",
        "# 기존 파일 최신 템플릿으로 갱신",
        "python setup_claude.py --type nodejs --overwrite",
        "",
        "# 도움말 보기",
        "python setup_claude.py --help",
      ]),
      spacer(120),

      new Paragraph({
        spacing: { before: 80, after: 40 },
        shading: { fill: COLOR.light, type: ShadingType.CLEAR },
        indent: { left: 200, right: 200 },
        children: [
          new TextRun({ text: "핵심 요약: ", bold: true, font: "Arial", size: 22, color: COLOR.primary }),
          new TextRun({ text: '"1회 실행 → 파일 커스터마이징 → Git 공유"', font: "Arial", size: 22, color: COLOR.primary, bold: true }),
        ],
      }),
      new Paragraph({
        spacing: { before: 0, after: 80 },
        shading: { fill: COLOR.light, type: ShadingType.CLEAR },
        indent: { left: 200, right: 200 },
        children: [
          new TextRun({ text: "이후 린트·차단 훅은 개발 중에 자동으로 동작합니다.", font: "Arial", size: 20, color: COLOR.muted }),
        ],
      }),
    ],
  }],
});

Packer.toBuffer(doc).then(buffer => {
  writeFileSync("D:/17_my_project/optimCladue/setup_claude_workflow_guide.docx", buffer);
  console.log("완료: setup_claude_workflow_guide.docx 생성됨");
});
