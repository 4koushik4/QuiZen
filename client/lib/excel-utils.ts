import * as XLSX from 'xlsx';
import { DefinitionQuestion } from '@shared/api';

export interface ExcelRow {
  Question?: string;
  'Model Answer'?: string;
  Keywords?: string;
  Difficulty?: string;
}

/**
 * Parse Excel file and convert to DefinitionQuestion array
 */
export async function parseExcelQuestions(file: File): Promise<DefinitionQuestion[]> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const data = e.target?.result;
        const workbook = XLSX.read(data, { type: 'binary' });
        const sheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[sheetName];
        const rows = XLSX.utils.sheet_to_json<ExcelRow>(sheet);

        const questions: DefinitionQuestion[] = rows
          .filter((row) => row.Question?.trim()) // Filter empty rows
          .map((row, index) => ({
            id: `imported_${Date.now()}_${index}`,
            type: 'definition_terminology',
            text: row.Question?.trim() || '',
            modelAnswer: row['Model Answer']?.trim() || '',
            keywords: row.Keywords?.split(',')
              .map((kw) => kw.trim())
              .filter((kw) => kw) || [],
            difficulty: (row.Difficulty?.toLowerCase() || 'medium') as 'easy' | 'medium' | 'hard',
            points: 0.5,
          }));

        if (questions.length === 0) {
          reject(new Error('No valid questions found in Excel file'));
        } else if (questions.length > 10) {
          reject(new Error(`Excel contains ${questions.length} questions. Maximum is 10 questions.`));
        } else {
          resolve(questions);
        }
      } catch (error) {
        reject(new Error(`Failed to parse Excel file: ${error instanceof Error ? error.message : 'Unknown error'}`));
      }
    };

    reader.onerror = () => {
      reject(new Error('Failed to read Excel file'));
    };

    reader.readAsBinaryString(file);
  });
}

/**
 * Generate a template Excel file for download
 */
export function downloadTemplate() {
  const templateData = [
    {
      Question: 'What is photosynthesis?',
      'Model Answer': 'Photosynthesis is the process by which plants convert light energy into chemical energy stored in glucose.',
      Keywords: 'light energy, glucose, plants, conversion',
      Difficulty: 'easy'
    },
    {
      Question: 'Define mitochondria and its primary function.',
      'Model Answer': 'Mitochondria is an organelle responsible for generating energy in the form of ATP through cellular respiration.',
      Keywords: 'organelle, ATP, energy, cellular respiration',
      Difficulty: 'medium'
    },
    {
      Question: 'What is osmosis?',
      'Model Answer': 'Osmosis is the movement of water molecules across a semipermeable membrane from an area of high water concentration to low water concentration.',
      Keywords: 'water molecules, semipermeable membrane, concentration gradient',
      Difficulty: 'medium'
    },
  ];

  const worksheet = XLSX.utils.json_to_sheet(templateData);
  
  // Set column widths for better readability
  worksheet['!cols'] = [
    { wch: 40 }, // Question
    { wch: 60 }, // Model Answer
    { wch: 40 }, // Keywords
    { wch: 12 }, // Difficulty
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Questions');

  XLSX.writeFile(workbook, 'definition-test-template.xlsx');
}
