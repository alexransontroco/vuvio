const images = [
  '/pitch-assets/earth-night-4k.jpg',
  '/pitch-assets/fisherman.jpg',
  '/pitch-assets/globe-branded.png',
  '/pitch-assets/watchvuvio.jpg',
  '/pitch-assets/Guide.jpg',
  '/pitch-assets/firefighter.jpg',
  '/pitch-assets/globe-pins.png',
  '/pitch-assets/ceciliaimagevuv.jpeg',
  '/pitch-assets/globevuvio.png',
];

const stripInline = value => value.replace(/\*\*(.*?)\*\*/g, '$1').replace(/\*(.*?)\*/g, '$1').trim();
const sectionBetween = (text, start, end) => {
  const startIndex = text.indexOf(start);
  if (startIndex < 0) return '';
  const bodyStart = startIndex + start.length;
  const endIndex = end ? text.indexOf(end, bodyStart) : -1;
  return text.slice(bodyStart, endIndex < 0 ? text.length : endIndex);
};
const slideBlocks = (text, pattern) => {
  const matches = [...text.matchAll(pattern)];
  return matches.map((match, index) => ({
    number: Number(match[1]),
    heading: match[2].trim(),
    text: text.slice(match.index + match[0].length, matches[index + 1]?.index ?? text.length),
  }));
};
const linesUnder = (block, heading) => {
  const marker = block.indexOf(heading);
  if (marker < 0) return '';
  const tail = block.slice(marker + heading.length);
  const next = tail.search(/\n\n\*\*/);
  return (next < 0 ? tail : tail.slice(0, next)).trim();
};

function parseDuration(value) {
  const text = String(value || '').trim().toLowerCase();
  if (!text) return '';
  const colon = text.match(/^(\d+):(\d{2})$/);
  if (colon) return `${colon[1]}:${colon[2]}`;
  const minutes = Number(text.match(/(\d+)\s*min/)?.[1] || 0);
  const seconds = Number(text.match(/(\d+)\s*(?:sec|s\b)/)?.[1] || 0);
  return minutes || seconds ? `${minutes}:${String(seconds).padStart(2, '0')}` : '';
}

export function parseIncoSlides(markdown = '') {
  return slideBlocks(markdown, /^## Slide (\d+) — (.+)$/gm).map(({ number, heading, text }) => {
    const duration = text.match(/^\*\*Durée\s*:\*\*\s*(.+)$/m)?.[1]?.trim() || '';
    const visual = linesUnder(text, '**Visuel suggéré** :');
    const quotedScript = text.match(/\*\*Script oral\s*:\*\*\s*\n([\s\S]*?)(?=\n\n\*\*Transition\*\*|$)/)?.[1] || '';
    const script = quotedScript.split('\n').map(line => line.replace(/^>\s?/, '').trim()).filter(Boolean).join('\n');
    const transition = text.match(/\*\*Transition\*\*:\s*([\s\S]*?)(?=\n\n|$)/)?.[1] || '';
    return {
      id: `inco-${number}`,
      number,
      title: heading,
      content: '',
      image: images[(number - 1) % images.length],
      layout: 'image-title',
      script,
      duration: parseDuration(duration),
      source: `docs/pitch-factory/PITCH-INCO-5MIN.md · slide ${number}`,
      validationStatus: 'À valider',
      hypothesis: '',
      notes: [visual && `Visuel suggéré par la source : ${visual}`, transition && `Transition orale : ${stripInline(transition)}`].filter(Boolean).join('\n\n'),
      variants: [],
    };
  });
}

export function parseFrenchTechLongSlides(markdown = '') {
  const longSection = sectionBetween(markdown, '## VERSION LONGUE', '## VERSION COURTE');
  return slideBlocks(longSection, /^#### Slide (\d+) — (.+)$/gm).map(({ number, heading, text }) => {
    const title = stripInline(text.match(/^\*\*Titre\*\*\s*:\s*(.+)$/m)?.[1] || heading);
    const message = stripInline(text.match(/^\*\*Message clé\*\*\s*:\s*([\s\S]*?)(?=\n\n\*\*Contenu suggéré\*\*)/m)?.[1] || '');
    const suggested = linesUnder(text, '**Contenu suggéré** :');
    const statuses = linesUnder(text, '**Statuts** :');
    const target = text.match(/(?:Durée cible|Durée)\s*:\s*(.+)$/mi)?.[1]?.trim() || '';
    const validationStatus = /\[MISSING\]/i.test(statuses) ? 'À compléter' : /\[VERIFY\]/i.test(statuses) ? 'À vérifier' : 'Storyboard';
    return {
      id: `ft20-${number}`,
      number,
      title,
      content: message,
      image: images[(number - 1) % images.length],
      layout: 'message',
      script: '',
      duration: parseDuration(target),
      source: `docs/pitch-factory/PITCH-FRENCH-TECH-STORYBOARD.md · version 20 min · slide ${number}`,
      validationStatus,
      hypothesis: /hypothèse|à étayer/i.test(`${suggested}\n${statuses}`) ? 'La source signale un élément hypothétique ou à étayer.' : '',
      notes: [suggested, statuses && `Statuts source :\n${statuses}`].filter(Boolean).join('\n\n'),
      variants: [],
    };
  });
}

export function parseFrenchTechShortSlides(markdown = '', longSlides = []) {
  const shortSection = sectionBetween(markdown, '## VERSION COURTE', '## Tableau des blocages');
  const rows = [...shortSection.matchAll(/^\|\s*(\d+)\s*\|\s*([^|]+)\|\s*([^|]+)\|\s*([^|]+)\|\s*$/gm)];
  return rows.map((match, index) => {
    const number = Number(match[1]);
    const title = match[2].trim();
    const mapping = match[3].trim();
    const duration = parseDuration(match[4]);
    const referencedNumbers = [...mapping.matchAll(/\d+/g)].map(value => Number(value[0]));
    const linked = referencedNumbers.map(ref => longSlides.find(slide => slide.number === ref)).filter(Boolean);
    return {
      id: `ft10-${number}`,
      number,
      title,
      content: linked.map(slide => slide.content).filter(Boolean).join('\n\n'),
      image: images[index % images.length],
      layout: 'message',
      script: '',
      duration,
      source: `docs/pitch-factory/PITCH-FRENCH-TECH-STORYBOARD.md · version 10 min · slide ${number}`,
      validationStatus: 'Storyboard',
      hypothesis: '',
      notes: `Correspondance source : ${mapping}. Script oral détaillé non fourni pour la version courte.`,
      variants: [],
    };
  });
}

export function parseMasterSlides(markdown = '') {
  return slideBlocks(markdown, /^\*\*Slide (\d+) — (.+?)\*\*.*$/gm).map(({ number, heading, text }) => {
    const source = stripInline(text.match(/^[-*]\s*Source\s*:\s*(.+)$/mi)?.[1] || 'Source à renseigner');
    const status = stripInline(text.match(/^[-*]\s*Statut\s*:\s*(.+)$/mi)?.[1] || 'Statut non précisé dans la source');
    const contentBrief = text.split('\n').map(line => line.trim()).filter(line => /^[-*]\s+/.test(line) && !/^[-*]\s*(Source|Statut)\s*:/i.test(line)).map(line => line.replace(/^[-*]\s+/, '').trim()).join('\n');
    const hypothesis = /hypothèse|à étayer|à vérifier/i.test(text) ? 'La source indique des hypothèses ou des éléments à étayer.' : '';
    const validationStatus = /bloqué|à créer|manquant/i.test(status) ? 'À compléter' : /à valider|vérifier/i.test(status) ? 'À valider' : /contenu disponible/i.test(status) ? 'Contenu disponible · validation à confirmer' : status;
    return {
      id: `master-${number}`,
      number,
      title: stripInline(heading),
      content: contentBrief,
      image: images[(number - 1) % images.length],
      layout: 'image-title',
      script: '',
      duration: '',
      source,
      validationStatus,
      hypothesis,
      notes: contentBrief || 'La source ne fournit pas de contenu complémentaire pour cette slide.',
      variants: [],
    };
  });
}

export function parsePitchFactorySources({ inco = '', frenchTech = '', master = '' } = {}) {
  const incoSlides = parseIncoSlides(inco);
  const frenchTech20 = parseFrenchTechLongSlides(frenchTech);
  return {
    master: parseMasterSlides(master),
    inco: incoSlides,
    ft10: parseFrenchTechShortSlides(frenchTech, frenchTech20),
    ft20: frenchTech20,
  };
}

export { parseDuration };
