const fs = require('fs');

const width = 920;
const padding = 28;
const columnGap = 24;
const rowGap = 16;
const cardWidth = (width - padding * 2 - columnGap) / 2;
const fullCardWidth = width - padding * 2;

const palette = {
  background: '#f6f8fa',
  surface: '#ffffff',
  border: '#d0d7de',
  text: '#24292f',
  muted: '#57606a',
  blue: '#0550ae',
  green: '#1a7f37',
};

const rows = [
  [
    {
      title: 'Languages',
      skills: [
        ['Python', '#3776AB'], ['C', '#00599C'], ['C++', '#00599C'], ['Java', '#ED8B00'],
        ['JavaScript', '#F7DF1E'], ['TypeScript', '#3178C6'], ['R', '#276DC3'], ['MATLAB', '#FF6F00'],
      ],
    },
    {
      title: 'Web & Application Development',
      skills: [
        ['Node.js', '#339933'], ['Express.js', '#000000'], ['NestJS', '#E0234E'], ['Flask', '#000000'],
        ['Celery', '#37814A'], ['Angular', '#DD0031'], ['React', '#20232a'], ['Vue.js', '#4FC08D'],
        ['HTML5', '#E34F26'], ['CSS3', '#1572B6'], ['Bootstrap', '#7952B3'], ['TailwindCSS', '#38B2AC'],
      ],
    },
  ],
  [
    {
      title: 'Data Science & Machine Learning',
      skills: [
        ['Pandas', '#150458'], ['NumPy', '#013243'], ['Matplotlib', '#11557C'], ['Seaborn', '#4B8BBE'],
        ['Scikit-Learn', '#F7931E'], ['TensorFlow', '#FF6F00'], ['PyTorch', '#EE4C2C'],
        ['OpenCV', '#5C3EE8'], ['Anaconda', '#44A833'], ['Keras', '#D00000'],
        ['XGBoost', '#EC6B23'], ['LightGBM', '#2CA25F'], ['CatBoost', '#FFCC00'],
        ['JAX', '#5F4B8B'], ['ONNX Runtime', '#005CED'],
      ],
    },
    {
      title: 'AI, NLP & Transformers',
      skills: [
        ['Hugging Face', '#FFD21E'], ['Transformers', '#FFD21E'], ['spaCy', '#09A3D5'], ['NLTK', '#154F3C'],
        ['LangChain', '#1C3C3C'], ['LlamaIndex', '#6B4EFF'], ['OpenAI API', '#412991'],
        ['Gemini API', '#4285F4'], ['Ollama', '#111111'], ['LoRA & PEFT', '#6A5ACD'],
        ['Hugging Face Datasets', '#FFD21E'], ['Accelerate', '#F7A501'], ['vLLM', '#5468FF'],
      ],
    },
  ],
  [
    {
      title: 'MLOps & Data Platforms',
      skills: [
        ['Kaggle', '#20BEFF'], ['Weights & Biases (W&B)', '#FFBE00'], ['MLflow', '#0194E2'],
        ['TensorBoard', '#FF6F00'], ['DVC', '#945DD6'], ['Jupyter', '#F37626'],
        ['Google Colab', '#F9AB00'], ['Apache Airflow', '#017CEE'], ['Apache Spark', '#E25A1C'],
        ['Hadoop', '#66CCFF'],
      ],
    },
    {
      title: 'Cloud, Systems & Developer Tools',
      skills: [
        ['Swagger', '#85EA2D'], ['AWS', '#232F3E'], ['Docker', '#0db7ed'], ['Vercel', '#000000'],
        ['Cloudinary', '#3448C5'], ['Linux', '#FCC624'], ['Kali Linux', '#557C94'],
        ['Postman', '#FF6C37'], ['Git', '#F05032'], ['GitHub', '#181717'],
        ['Bitbucket', '#0052CC'], ['Jira', '#0052CC'],
      ],
    },
  ],
  [
    {
      title: 'Databases & Data Stores',
      skills: [
        ['PostgreSQL', '#4169E1'], ['MongoDB', '#47A248'], ['MySQL', '#4479A1'],
        ['SQLite', '#003B57'], ['Redis', '#DC382D'], ['MariaDB', '#003545'],
        ['Firebase', '#FFCA28'], ['DynamoDB', '#4053D6'], ['Supabase', '#3FCF8E'],
        ['Elasticsearch', '#005571'], ['Snowflake', '#29B5E8'], ['BigQuery', '#4285F4'],
        ['Cassandra', '#1287B1'], ['ChromaDB', '#FF6F61'], ['Pinecone', '#000000'],
        ['Qdrant', '#DC244C'],
      ],
    },
    null,
  ],
];

function escapeXml(value) {
  return value.replace(/[<>&'"]/g, character => ({
    '<': '&lt;',
    '>': '&gt;',
    '&': '&amp;',
    "'": '&apos;',
    '"': '&quot;',
  })[character]);
}

function wrapSkills(skills, contentWidth) {
  const rows = [];
  let row = [];
  let rowWidth = 0;

  for (const [name, color] of skills) {
    const pillWidth = Math.ceil(name.length * 7.1 + 34);
    const nextWidth = rowWidth + (row.length ? 8 : 0) + pillWidth;

    if (nextWidth > contentWidth && row.length) {
      rows.push(row);
      row = [];
      rowWidth = 0;
    }

    row.push({ name, color, width: pillWidth });
    rowWidth += (row.length > 1 ? 8 : 0) + pillWidth;
  }

  if (row.length) rows.push(row);
  return rows;
}

function renderCategory(category, x, y, categoryWidth) {
  const contentWidth = categoryWidth - 36;
  const rows = wrapSkills(category.skills, contentWidth);
  const titleY = y + 20;
  let markup = `
    <rect x="${x}" y="${y}" width="${categoryWidth}" height="${40 + rows.length * 32}" rx="12" class="categoryCard" />
    <text x="${x + 18}" y="${titleY}" class="category">${escapeXml(category.title)}</text>
    <rect x="${x + 18}" y="${y + 29}" width="${contentWidth}" height="1" fill="${palette.border}" />
  `;

  rows.forEach((row, rowIndex) => {
    let pillX = x + 18;
    const pillY = y + 40 + rowIndex * 32;

    row.forEach(skill => {
      markup += `
        <rect x="${pillX}" y="${pillY}" width="${skill.width}" height="25" rx="12.5" class="pill" />
        <circle cx="${pillX + 12}" cy="${pillY + 12.5}" r="3.5" fill="${skill.color}" />
        <text x="${pillX + 21}" y="${pillY + 17}" class="skill">${escapeXml(skill.name)}</text>
      `;
      pillX += skill.width + 8;
    });
  });

  return { markup, height: 40 + rows.length * 32 };
}

let y = 112;
let categoriesMarkup = '';
let contentHeight = 0;
const skillGroups = rows.flatMap(row => row.filter(Boolean));

for (const row of rows) {
  const isFullWidth = row[1] === null;
  const categoryWidth = isFullWidth ? fullCardWidth : cardWidth;
  const rendered = row.filter(Boolean).map((category, index) => {
    const x = isFullWidth
      ? padding
      : padding + index * (cardWidth + columnGap);
    return renderCategory(category, x, y, categoryWidth);
  });
  const rowHeight = Math.max(...rendered.map(category => category.height));
  categoriesMarkup += rendered.map(category => category.markup).join('');
  y += rowHeight + rowGap;
  contentHeight += rowHeight + rowGap;
}
contentHeight -= rowGap;
const height = 112 + contentHeight + padding;
const allSkills = skillGroups.flatMap(category => category.skills);
const uniqueNames = new Set(allSkills.map(([name]) => name));

if (uniqueNames.size !== allSkills.length) {
  throw new Error('Technology list contains duplicate entries.');
}

const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="title description">
  <title id="title">Technology stack</title>
  <desc id="description">Languages, web development, data science, machine learning, AI, NLP, transformers, MLOps, developer tools, and databases.</desc>
  <defs>
    <linearGradient id="stackFrameGradient" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${palette.blue}" />
      <stop offset="100%" stop-color="${palette.green}" />
    </linearGradient>
    <style>
      .title { font: 700 21px 'Segoe UI', Arial, sans-serif; fill: ${palette.blue}; letter-spacing: .3px; }
      .subtitle { font: 13px 'Segoe UI', Arial, sans-serif; fill: ${palette.muted}; }
      .category { font: 600 14px 'Segoe UI', Arial, sans-serif; fill: ${palette.text}; }
      .skill { font: 12px 'Segoe UI', Arial, sans-serif; fill: ${palette.text}; }
      .categoryCard { fill: ${palette.background}; stroke: ${palette.border}; stroke-width: 1; }
      .pill { fill: ${palette.surface}; stroke: ${palette.border}; stroke-width: 1; }
    </style>
  </defs>
  <rect x="1" y="1" width="${width - 2}" height="${height - 2}" rx="18" fill="${palette.surface}" stroke="url(#stackFrameGradient)" stroke-width="2" />
  <text x="${padding + 18}" y="42" class="title">Technology Stack</text>
  <text x="${padding + 18}" y="67" class="subtitle">A categorized overview of the tools and technologies in my toolkit</text>
  <line x1="${padding + 18}" y1="84" x2="${width - padding - 18}" y2="84" stroke="${palette.border}" />
  ${categoriesMarkup}
</svg>`;

fs.writeFileSync('extra-cards.svg', svg.replace(/[ \t]+$/gm, ''));
console.log(`Created extra-cards.svg with ${allSkills.length} technologies across ${skillGroups.length} categories.`);
