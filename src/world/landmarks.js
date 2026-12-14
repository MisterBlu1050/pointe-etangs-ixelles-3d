export const VIEWPOINTS = [
  {
    id: 'aerial',
    shortLabel: '3D Aérien',
    title: 'Pointe des Étangs d\'Ixelles · Vue Aérienne 3D',
    subtitle: 'Mode Google Maps 3D · Exploration libre',
    description:
      'Vue d\'ensemble de l\'extrémité nord du Grand Étang d\'Ixelles (actuelle Place Flagey / Sainte-Croix) au XVIIIe siècle, reconstituée à partir des trois vues historiques.',
    pos: [-26, 36, 76],
    target: [4, 2, -6],
    mode: 'map',
    referenceImg: null,
  },
  {
    id: 'vue1',
    shortLabel: 'Vue 1 · Barque & Quai',
    title: 'Vue 1 · Barque, Chapelle et Quai de Pierre',
    subtitle: 'Correspondance directe avec la vue source n°1',
    description:
      'Depuis l\'étang vers le nord-ouest : maison à colombages et annexe au toit rouge à gauche, Chapelle Sainte-Croix et son clocheton au centre, quai de pierre bordé d\'arbres et maisons blanches à droite, barque au premier plan.',
    pos: [22, 3.6, 34],
    target: [-3, 4.2, -18],
    mode: 'street',
    referenceImg: './references/vue1.jpg',
  },
  {
    id: 'vue2',
    shortLabel: 'Vue 2 · Chapelle',
    title: 'Vue 2 · Façade Sud de la Chapelle Sainte-Croix',
    subtitle: 'Correspondance directe avec la vue source n°2',
    description:
      'Vue rapprochée sur le flanc sud de la chapelle : cinq baies en lunette semi-circulaires, haute toiture en ardoise à croupe, clocheton à bulbe, charrette attelée sur le parvis et auberge « Au Grand Pierre » à droite.',
    pos: [2, 2.8, 18],
    target: [3, 4.8, -19],
    mode: 'street',
    referenceImg: './references/vue2.jpg',
  },
  {
    id: 'vue3',
    shortLabel: 'Vue 3 · Promenade & Îlot',
    title: 'Vue 3 · Promenade Ouest et Îlot aux Saules',
    subtitle: 'Correspondance directe avec la vue source n°3',
    description:
      'Panorama depuis le sentier arboré de la rive ouest : promeneurs du XVIIIe siècle au premier plan, îlot herbeux aux deux saules têtards entouré de cygnes et canards, rideau de peupliers à droite et pointe du village au fond.',
    pos: [-46, 4.4, 86],
    target: [14, 3.0, 12],
    mode: 'street',
    referenceImg: './references/vue3.jpg',
  },
  {
    id: 'plan2d',
    shortLabel: 'Plan 2D',
    title: 'Plan 2D · Carte de la Pointe des Étangs',
    subtitle: 'Vue zénithale style Google Maps',
    description:
      'Lecture cartographique du bassin nord, de la rive naturelle du parvis, du quai de pierre à l\'est, de l\'îlot aux saules et de la promenade arborée à l\'ouest.',
    pos: [0, 128, 22],
    target: [0, 0, 14],
    mode: 'map',
    referenceImg: null,
  },
  {
    id: 'parvis',
    shortLabel: 'Parvis & Auberge',
    title: 'Parvis Sainte-Croix & « Au Grand Pierre »',
    subtitle: 'Promenade Street View à hauteur des yeux',
    description:
      'À pied sur le parvis en terre battue entre le flanc sud de la chapelle, la charrette de ferme et la rangée de maisons brabançonnes menant à l\'auberge « Au Grand Pierre ».',
    pos: [14, 2.5, -5],
    target: [6, 3.6, -20],
    mode: 'street',
    referenceImg: './references/vue2.jpg',
  },
  {
    id: 'islet',
    shortLabel: 'Îlot aux Saules',
    title: 'L\'Îlot aux Saules & les Barques',
    subtitle: 'Au ras de l\'eau sur le Grand Étang',
    description:
      'Petit îlot herbeux au milieu de l\'étang portant deux saules têtards noueux, entouré de roseaux, cygnes et barques de promenade.',
    pos: [-8, 3.2, 50],
    target: [13, 2.2, 36],
    mode: 'street',
    referenceImg: './references/vue3.jpg',
  },
];

export const LANDMARKS = [
  {
    id: 'chapelle',
    name: 'Chapelle Sainte-Croix',
    category: 'Patrimoine · XVIIIe s.',
    pos: [2, 13.5, -19.5],
    flyPos: [4, 3.2, 11],
    flyTarget: [2, 5.2, -19.5],
    description:
      'Première église/chapelle Sainte-Croix au bord du Grand Étang : maçonnerie de pierre claire, cinq baies en lunette au sud, toit d\'ardoise à croupe et clocheton à bulbe surmonté d\'une croix.',
    referenceImg: './references/vue2.jpg',
  },
  {
    id: 'colombages',
    name: 'Maison à Colombages & Annexe',
    category: 'Bâti vernaculaire',
    pos: [-24, 9.5, -18.5],
    flyPos: [-16, 4.0, 6],
    flyTarget: [-24, 4.0, -18.5],
    description:
      'Maison blanchie à la chaux à étage en encorbellement à colombages et toiture sombre à deux lucarnes, prolongée par une aile basse au toit de tuiles rouges.',
    referenceImg: './references/vue1.jpg',
  },
  {
    id: 'auberge',
    name: 'Auberge « Au Grand Pierre »',
    category: 'Commerce & Village',
    pos: [26, 10.5, -21.8],
    flyPos: [25, 3.0, -4],
    flyTarget: [26, 4.2, -21.8],
    description:
      'Rangée de maisons brabançonnes accolées à l\'est de la chapelle, dominée par la façade crème de l\'auberge « Au Grand Pierre » et un colombier en briques à l\'arrière.',
    referenceImg: './references/vue2.jpg',
  },
  {
    id: 'quai',
    name: 'Quai de Pierre (Rive Est)',
    category: 'Aménagement de berge',
    pos: [37, 5.0, 14],
    flyPos: [24, 4.5, 32],
    flyTarget: [38, 3.5, 10],
    description:
      'Mur de quai appareillé en pierre bordant la rive orientale, planté d\'un alignement régulier d\'arbres devant les façades blanches aux toits de tuiles.',
    referenceImg: './references/vue1.jpg',
  },
  {
    id: 'ilot',
    name: 'Îlot aux Saules',
    category: 'Nature & Étang',
    pos: [14, 5.8, 38],
    flyPos: [-6, 3.5, 49],
    flyTarget: [14, 2.2, 38],
    description:
      'Îlot herbeux couvert de roseaux portant deux saules têtards penchés au-dessus de l\'eau, lieu de repos des cygnes et canards du Grand Étang.',
    referenceImg: './references/vue3.jpg',
  },
  {
    id: 'promenade',
    name: 'Promenade de la Rive Ouest',
    category: 'Sentier & Belvédère',
    pos: [-44, 5.5, 58],
    flyPos: [-42, 3.8, 72],
    flyTarget: [6, 3.4, -10],
    description:
      'Sentier de terre battue serpentant sous de grands feuillus sur la berge occidentale, offrant la vue panoramique classique sur la pointe des étangs.',
    referenceImg: './references/vue3.jpg',
  },
];
