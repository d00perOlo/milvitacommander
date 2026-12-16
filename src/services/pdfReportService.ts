import pdfMakeModule, { PdfMakeBrowserInstance } from 'pdfmake/build/pdfmake';
import robotoFontContainer from 'pdfmake/build/fonts/Roboto';
import type {
  Content,
  CustomTableLayout,
  TableCell,
  TDocumentDefinitions,
} from 'pdfmake/interfaces';
import { AIAgent, DataQualityTag, ReportDocument } from '../types/milvita';
import {
  PL_AGENT_NAMES,
  PL_CITATION_STATUS_LABELS,
  PL_DATA_QUALITY_LABELS,
  PL_VERIFICATION_STATUS_LABELS,
} from '../utils/labelsPl';

let fontsRegistered = false;

function getPdfMake(): PdfMakeBrowserInstance {
  const pm: PdfMakeBrowserInstance = pdfMakeModule.default ?? pdfMakeModule;

  if (!fontsRegistered) {
    const fc = robotoFontContainer.default ?? robotoFontContainer;
    if (typeof pm.addFontContainer === 'function') {
      pm.addFontContainer(fc);
    } else if (typeof pm.addVirtualFileSystem === 'function' && fc?.vfs) {
      pm.addVirtualFileSystem(fc.vfs);
    }
    fontsRegistered = true;
  }

  return pm;
}

const QUALITY_STYLES: Record<DataQualityTag, { color: string; bg: string }> = {
  VERIFIED: { color: '#16803C', bg: '#E6F4EA' },
  CALCULATED: { color: '#235789', bg: '#EBF3FA' },
  INFERRED: { color: '#946300', bg: '#FDF5E6' },
  MISSING: { color: '#404040', bg: '#F0F0F0' },
  CONFLICT: { color: '#C83B35', bg: '#FBEAEA' },
};

const VERIFICATION_COLOR: Record<ReportDocument['verificationStatus'], string> = {
  VERIFIED: '#16803C',
  PARTIAL_VERIFIED: '#946300',
  CONFLICT_DETECTED: '#C83B35',
  DRAFT_DEMO: '#3478B8',
};

const win95GridLayout: CustomTableLayout = {
  hLineWidth: (i, node) => (i === 0 || i === node.table.body.length ? 1.2 : 0.75),
  vLineWidth: (i, node) =>
    i === 0 || i === (node.table.widths?.length ?? 0) ? 1.2 : 0.75,
  hLineColor: (i, node) =>
    i === 0 || i === node.table.body.length ? '#404040' : '#A8A8A8',
  vLineColor: (i, node) =>
    i === 0 || i === (node.table.widths?.length ?? 0) ? '#404040' : '#A8A8A8',
  paddingLeft: () => 6,
  paddingRight: () => 6,
  paddingTop: () => 5,
  paddingBottom: () => 5,
};

export async function downloadReportAsPdf(
  report: ReportDocument,
  agents: AIAgent[]
): Promise<void> {
  const pm = getPdfMake();

  const agentNames = report.agents
    .map((id) => PL_AGENT_NAMES[id] || agents.find((a) => a.id === id)?.name || id)
    .join(', ');

  const findingsRows: TableCell[][] = [
    [
      { text: 'PARAMETR / USTALENIE', style: 'tableHeader' },
      { text: 'WARTOŚĆ', style: 'tableHeader' },
      { text: 'KLASYFIKACJA', style: 'tableHeader', alignment: 'center' },
      { text: 'ŹRÓDŁO DANYCH', style: 'tableHeader' },
    ],
    ...(report.findings.length === 0
      ? [
          [
            {
              text: 'Brak szczegółowych ustaleń w tym raporcie.',
              style: 'cellMuted',
              colSpan: 4,
            },
            {},
            {},
            {},
          ],
        ]
      : report.findings.map((f, idx): TableCell[] => {
          const qStyle = QUALITY_STYLES[f.quality];
          const rowBg = idx % 2 === 1 ? '#F7F8FA' : '#FFFFFF';
          return [
            { text: f.title, style: 'cellBold', fillColor: rowBg },
            { text: f.value, style: 'cellValue', fillColor: rowBg },
            {
              text: PL_DATA_QUALITY_LABELS[f.quality] ?? f.quality,
              style: 'qualityTag',
              color: qStyle.color,
              fillColor: qStyle.bg,
              alignment: 'center',
            },
            {
              stack: [
                { text: f.source, style: 'cellMuted' },
                ...(f.note
                  ? [{ text: f.note, style: 'cellNote', margin: [0, 2, 0, 0] as [number, number, number, number] }]
                  : []),
              ],
              fillColor: rowBg,
            },
          ];
        })),
  ];

  const docDefinition: TDocumentDefinitions = {
    pageSize: 'A4',
    pageMargins: [28, 28, 28, 40],
    info: {
      title: `${report.id} — ${report.title}`,
      author: 'MILVITA COMMANDER',
      subject: report.sourceCommand,
      creator: 'MILVITA COMMANDER — Centrum Raportów',
    },
    defaultStyle: {
      font: 'Roboto',
      fontSize: 9,
      color: '#202020',
    },
    footer: (currentPage, pageCount) => ({
      margin: [28, 8, 28, 0],
      table: {
        widths: ['*', 'auto'],
        body: [
          [
            {
              text: `MILVITA COMMANDER · ${report.id} · ${report.isDemo ? 'TRYB DEMO' : 'SYSTEM'}`,
              fontSize: 7.5,
              color: '#525252',
              border: [false, true, false, false],
              borderColor: ['#808080', '#808080', '#808080', '#808080'],
            },
            {
              text: `Strona ${currentPage} z ${pageCount}`,
              fontSize: 7.5,
              bold: true,
              color: '#202020',
              alignment: 'right',
              border: [false, true, false, false],
              borderColor: ['#808080', '#808080', '#808080', '#808080'],
            },
          ],
        ],
      },
    }),
    content: [
      // Windows 95 Navy Titlebar
      {
        table: {
          widths: [18, '*', 'auto'],
          body: [
            [
              {
                text: 'M',
                bold: true,
                fontSize: 10,
                color: '#172604',
                fillColor: '#84CC16',
                alignment: 'center',
                margin: [0, 2, 0, 2],
              },
              {
                text: 'MILVITA COMMANDER — CENTRUM RAPORTÓW',
                bold: true,
                fontSize: 10.5,
                color: '#FFFFFF',
                fillColor: '#1B365D',
                margin: [2, 2, 0, 2],
              },
              {
                text: report.isDemo ? 'TRYB DEMO' : 'RAPORT',
                bold: true,
                fontSize: 8,
                color: '#172604',
                fillColor: '#84CC16',
                alignment: 'center',
                margin: [4, 3, 4, 2],
              },
            ],
          ],
        },
        layout: {
          hLineWidth: () => 1.5,
          vLineWidth: () => 1,
          hLineColor: () => '#0C1B33',
          vLineColor: () => '#0C1B33',
          paddingLeft: () => 4,
          paddingRight: () => 4,
          paddingTop: () => 4,
          paddingBottom: () => 4,
        },
        margin: [0, 0, 0, 8],
      },

      // Metadata Table (Win95 Sunken Grid)
      {
        table: {
          widths: [98, '*', 98, '*'],
          body: [
            [
              { text: 'ID RAPORTU', style: 'metaLabel' },
              { text: report.id, style: 'metaValueBold' },
              { text: 'ID WYKONANIA', style: 'metaLabel' },
              { text: report.executionId, style: 'metaValueBold' },
            ],
            [
              { text: 'DATA WYDANIA', style: 'metaLabel' },
              { text: report.createdAt, style: 'metaValue' },
              { text: 'STATUS WERYFIKACJI', style: 'metaLabel' },
              {
                text:
                  PL_VERIFICATION_STATUS_LABELS[report.verificationStatus] ??
                  report.verificationStatus,
                bold: true,
                fontSize: 8.5,
                color: VERIFICATION_COLOR[report.verificationStatus],
                fillColor: '#FFFFFF',
              },
            ],
            [
              { text: 'POLECENIE ŹRÓDŁOWE', style: 'metaLabel' },
              { text: `"${report.sourceCommand}"`, style: 'metaValue', colSpan: 3 },
              {},
              {},
            ],
            [
              { text: 'ZESPÓŁ AGENTÓW', style: 'metaLabel' },
              { text: agentNames, style: 'metaValue', colSpan: 3 },
              {},
              {},
            ],
          ],
        },
        layout: win95GridLayout,
        margin: [0, 0, 0, 10],
      },

      // Title & Executive Summary Box
      {
        table: {
          widths: ['*'],
          body: [
            [
              {
                text: 'TYTUŁ I PODSUMOWANIE WYKONAWCZE',
                style: 'sectionHeader',
              },
            ],
            [
              {
                stack: [
                  {
                    text: report.title,
                    fontSize: 12,
                    bold: true,
                    color: '#1B365D',
                    margin: [0, 0, 0, 5],
                  },
                  {
                    text: report.summary,
                    fontSize: 9,
                    lineHeight: 1.35,
                    color: '#202020',
                  },
                ],
                fillColor: '#FFFFFF',
              },
            ],
            [
              {
                text: 'REGUŁA AGENTA AUDYTORA: Dane oznaczone jako OSZACOWANE są estymacjami i nie są promowane do statusu POTWIERDZONE bez potwierdzenia źródłowego.',
                fontSize: 7.5,
                color: '#235789',
                fillColor: '#F6F9FC',
              },
            ],
          ],
        },
        layout: win95GridLayout,
        margin: [0, 0, 0, 10],
      },

      // Detailed Findings Tabular Section
      {
        text: 'WYNIKI SZCZEGÓŁOWE I KLASYFIKACJA JAKOŚCI DANYCH',
        style: 'blockLabel',
        margin: [0, 0, 0, 4],
      },
      {
        table: {
          headerRows: 1,
          dontBreakRows: true,
          widths: ['26%', '24%', '16%', '34%'],
          body: findingsRows,
        },
        layout: win95GridLayout,
        margin: [0, 0, 0, 10],
      },

      // Conclusions & Recommendations 2-column Win95 Table
      {
        table: {
          dontBreakRows: true,
          widths: ['50%', '50%'],
          body: [
            [
              { text: 'WNIOSKI', style: 'sectionHeader' },
              { text: 'REKOMENDACJE', style: 'sectionHeader' },
            ],
            [
              {
                ul: report.conclusions.map((c): Content => ({ text: c, margin: [0, 0, 0, 3] })),
                fontSize: 8.5,
                lineHeight: 1.3,
                fillColor: '#FFFFFF',
              },
              {
                ul: report.recommendations.map((r): Content => ({ text: r, margin: [0, 0, 0, 3] })),
                fontSize: 8.5,
                lineHeight: 1.3,
                fillColor: '#FFFFFF',
              },
            ],
          ],
        },
        layout: win95GridLayout,
        margin: [0, 0, 0, 10],
      },

      // Knowledge Center Citations Table (when attached)
      ...(report.knowledgeCitations && report.knowledgeCitations.length > 0
        ? [
            {
              text: 'CYTOWANIA I ŹRÓDŁA Z CENTRUM WIEDZY',
              style: 'blockLabel',
              margin: [0, 0, 0, 4] as [number, number, number, number],
            },
            {
              table: {
                headerRows: 1,
                dontBreakRows: true,
                widths: ['26%', '12%', '18%', '44%'],
                body: [
                  [
                    { text: 'DOKUMENT', style: 'tableHeader' },
                    { text: 'STRONA', style: 'tableHeader', alignment: 'center' as const },
                    { text: 'STATUS', style: 'tableHeader', alignment: 'center' as const },
                    { text: 'FRAGMENT', style: 'tableHeader' },
                  ],
                  ...report.knowledgeCitations.map((cit, idx): TableCell[] => {
                    const rowBg = idx % 2 === 1 ? '#F7F8FA' : '#FFFFFF';
                    return [
                      { text: `${cit.documentTitle} (${cit.originalFileName})`, style: 'cellBold', fillColor: rowBg },
                      { text: `Str. ${cit.pageNumber}`, style: 'cellValue', alignment: 'center', fillColor: rowBg },
                      {
                        text: PL_CITATION_STATUS_LABELS[cit.citationStatus] ?? cit.citationStatus,
                        style: 'qualityTag',
                        alignment: 'center',
                        fillColor: rowBg,
                      },
                      { text: cit.excerpt, style: 'cellMuted', fillColor: rowBg },
                    ];
                  }),
                ],
              },
              layout: win95GridLayout,
              margin: [0, 0, 0, 10] as [number, number, number, number],
            },
          ]
        : []),

      // Data Sources Footer Table
      {
        table: {
          widths: [105, '*'],
          body: [
            [
              { text: 'ŹRÓDŁA DANYCH', style: 'metaLabel' },
              { text: report.dataSources.join('  ·  '), style: 'metaValue' },
            ],
          ],
        },
        layout: win95GridLayout,
      },
    ],
    styles: {
      metaLabel: {
        fontSize: 7.5,
        bold: true,
        color: '#404040',
        fillColor: '#E8E8E8',
      },
      metaValue: {
        fontSize: 8.5,
        color: '#202020',
        fillColor: '#FFFFFF',
      },
      metaValueBold: {
        fontSize: 8.5,
        bold: true,
        color: '#1B365D',
        fillColor: '#FFFFFF',
      },
      sectionHeader: {
        fontSize: 8.5,
        bold: true,
        color: '#202020',
        fillColor: '#E8E8E8',
      },
      blockLabel: {
        fontSize: 8.5,
        bold: true,
        color: '#202020',
      },
      tableHeader: {
        fontSize: 7.5,
        bold: true,
        color: '#202020',
        fillColor: '#E8E8E8',
      },
      cellBold: {
        fontSize: 8.5,
        bold: true,
        color: '#202020',
      },
      cellValue: {
        fontSize: 8.5,
        bold: true,
        color: '#1B365D',
      },
      qualityTag: {
        fontSize: 7.5,
        bold: true,
      },
      cellMuted: {
        fontSize: 8,
        color: '#404040',
      },
      cellNote: {
        fontSize: 7.5,
        italics: true,
        color: '#946300',
      },
    },
  };

  await pm.createPdf(docDefinition).download(`${report.id}_MILVITA.pdf`);
}
