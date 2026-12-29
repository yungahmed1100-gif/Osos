import { Document, Page, Path, Svg, Text, View } from '@react-pdf/renderer'
import dayjs from 'dayjs'
import type { Snapshot } from 'valtio'

import { type QueryResult } from '../types'
import { NotebookPdfMarkdown } from './NotebookPdfMarkdown'
import { NotebookPdfQueryCell } from './NotebookPdfQueryCell'
import { pdfStyles } from './theme'
import { isQueryCell, type Cell } from '@/data/content/notebooks/notebook-schema'

interface NotebookPdfDocumentProps {
  name: string
  projectName?: string
  cells: readonly Snapshot<Cell>[]
  results: ReadonlyMap<string, QueryResult>
}

function OsosLogoMark() {
  return (
    <Svg viewBox="0 -29.5 266 266" style={pdfStyles.headerLogoMark}>
      <Path
        d="M127 0H250C258.8 0 266 7.2 266 16V42C266 50.8 258.8 58 250 58H127C118.2 58 111 50.8 111 42V16C111 7.2 118.2 0 127 0Z"
        fill="#DB161B"
      />
      <Path
        d="M72 75H182V96C182 117 166 133 148 133H72C63.2 133 56 125.8 56 117V91C56 82.2 63.2 75 72 75Z"
        fill="#DB161B"
      />
      <Path
        d="M198 75H250C258.8 75 266 82.2 266 91V117C266 125.8 258.8 133 250 133H230C205.7 133 186 152.7 186 177V191C186 199.8 178.8 207 170 207H16C7.2 207 0 199.8 0 191V165C0 156.2 7.2 149 16 149H148C175.6 149 198 126.6 198 99V75Z"
        fill="#00843D"
      />
    </Svg>
  )
}

export function NotebookPdfDocument({
  name,
  projectName,
  cells,
  results,
}: NotebookPdfDocumentProps) {
  const exportedDate = dayjs().format('MMM D, YYYY')

  return (
    <Document title={name}>
      <Page size="A4" style={pdfStyles.page}>
        <View style={pdfStyles.headerBanner}>
          <View style={pdfStyles.headerLeft}>
            <View style={pdfStyles.headerLogoRow}>
              <OsosLogoMark />
              <Text style={pdfStyles.headerLogoText}>Osos</Text>
            </View>
            <Text style={pdfStyles.headerLabel}>EXPLORER NOTEBOOK</Text>
          </View>
          <View style={pdfStyles.headerRight}>
            <Text style={pdfStyles.headerTitle}>{name}</Text>
            <Text style={pdfStyles.headerMeta}>Exported {exportedDate}</Text>
            {projectName !== undefined && (
              <Text style={pdfStyles.headerMeta}>Project: {projectName}</Text>
            )}
          </View>
        </View>
        <View style={pdfStyles.headerRule} />

        {cells.map((cell) =>
          isQueryCell(cell) ? (
            <NotebookPdfQueryCell key={cell._id} cell={cell} result={results.get(cell._id)} />
          ) : (
            <NotebookPdfMarkdown key={cell._id} markdown={cell.text} />
          )
        )}
      </Page>
    </Document>
  )
}
