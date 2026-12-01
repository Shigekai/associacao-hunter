import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { Binary, type Db } from 'mongodb';

export type LocationDoc = {
  _id: number;
  name: string;
  type: string;
  description: string;
};

export type ArcDoc = {
  _id: number;
  name: string;
  description: string;
  startChapter: number;
  endChapter: number | null;
};

export type NenCategoryDoc = {
  _id: number;
  name: string;
  description: string;
  affinities: {
    targetCategoryId: number;
    efficiencyPercent: number;
  }[];
};

export type AffiliationDoc = {
  _id: number;
  name: string;
  type: string;
  description: string;
  locationIds: number[];
};

export type CharacterDoc = {
  _id: number;
  firstName: string;
  lastName: string | null;
  nicknames: string[];
  birthDate: string | null;
  sex: 'Masculino' | 'Feminino' | 'Outro' | null;
  isAlive: boolean;
  birthplaceId: number | null;
  nenCategories: {
    categoryId: number;
    affinityType: 'Principal' | 'Secundária';
  }[];
  affiliations: {
    affiliationId: number;
    role: string;
    joinedArcId: number;
    leftArcId: number | null;
  }[];
  arcIds: number[];
  abilities: {
    name: string;
    description: string;
    debutArcId: number | null;
    isNen: boolean;
    hatsuType: string | null;
    auraCost: number | null;
    categoryIds: number[];
    conditions: {
      description: string;
      type: string;
    }[];
  }[];
  items: {
    name: string;
    description: string;
    isNen: boolean;
    conjuredBy: string | null;
    debutArcId: number | null;
  }[];
};

export type CharacterPortraitDoc = {
  _id: number;
  content: Binary;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
};

export type FightDoc = {
  _id: number;
  fighterAId: number;
  fighterBId: number;
  winnerId: number | null;
  locationId: number;
  foughtOn: string;
  durationMinutes: number;
};

export type CounterDoc = {
  _id: string;
  seq: number;
};

const LOCATIONS: LocationDoc[] = [
  { _id: 1, name: 'Ilha da Baleia', type: 'Ilha', description: 'Ilha onde Gon foi criado pela tia Mito' },
  { _id: 2, name: 'Montanha Kukuroo', type: 'Montanha', description: 'Montanha onde fica a mansão da Família Zoldyck' },
  { _id: 3, name: 'República de Padokea', type: 'País', description: 'País onde fica a Montanha Kukuroo' },
  { _id: 4, name: 'Floresta Lukso', type: 'Floresta', description: 'Floresta da província de Lukso onde vivia o Clã Kurta' },
  { _id: 5, name: 'Meteor City', type: 'Cidade', description: 'Cidade-lixão isolada, berço da Trupe Fantasma' },
  { _id: 6, name: 'NGL', type: 'País', description: 'Neo-Green Life, país sem tecnologia onde a Rainha das Formigas Quimera se instalou' },
  { _id: 7, name: 'Gorteau Oriental', type: 'País', description: 'Ditadura tomada pelo Rei das Formigas Quimera' },
  { _id: 8, name: 'Torre Celestial', type: 'Prédio', description: 'Torre de 251 andares dedicada a lutas' },
  { _id: 9, name: 'Swardani City', type: 'Cidade', description: 'Cidade da sede da Associação Hunter' },
];

const ARCS: ArcDoc[] = [
  { _id: 1, name: 'Exame Hunter', description: '287º Exame Hunter e o resgate de Killua na Família Zoldyck', startChapter: 1, endChapter: 43 },
  { _id: 2, name: 'Torre Celestial', description: 'Lutas na Torre Celestial e o aprendizado de Nen', startChapter: 44, endChapter: 63 },
  { _id: 3, name: 'Yorknew City', description: 'Leilão de Yorknew e o confronto com a Trupe Fantasma', startChapter: 64, endChapter: 119 },
  { _id: 4, name: 'Greed Island', description: 'O jogo criado por Ging e seus amigos', startChapter: 120, endChapter: 185 },
  { _id: 5, name: 'Formigas Quimera', description: 'Invasão das Formigas Quimera e a luta contra o Rei', startChapter: 186, endChapter: 318 },
  { _id: 6, name: 'Eleição do Presidente', description: 'Escolha do sucessor de Netero na Associação Hunter', startChapter: 319, endChapter: 339 },
  { _id: 7, name: 'Concurso de Sucessão', description: 'Expedição ao Continente Negro e disputa dos príncipes de Kakin', startChapter: 340, endChapter: null },
];

const NEN_CATEGORIES: NenCategoryDoc[] = [
  {
    _id: 1,
    name: 'Intensificação',
    description: 'Fortalece o corpo e objetos com aura, inclusive a cura.',
    affinities: [
      { targetCategoryId: 2, efficiencyPercent: 80 },
      { targetCategoryId: 3, efficiencyPercent: 60 },
      { targetCategoryId: 4, efficiencyPercent: 0 },
      { targetCategoryId: 5, efficiencyPercent: 60 },
      { targetCategoryId: 6, efficiencyPercent: 80 },
    ],
  },
  {
    _id: 2,
    name: 'Transmutação',
    description: 'Muda as propriedades da aura (ex.: eletricidade, elasticidade).',
    affinities: [
      { targetCategoryId: 1, efficiencyPercent: 80 },
      { targetCategoryId: 3, efficiencyPercent: 80 },
      { targetCategoryId: 4, efficiencyPercent: 0 },
      { targetCategoryId: 5, efficiencyPercent: 40 },
      { targetCategoryId: 6, efficiencyPercent: 60 },
    ],
  },
  {
    _id: 3,
    name: 'Materialização',
    description: 'Cria objetos físicos a partir de aura.',
    affinities: [
      { targetCategoryId: 1, efficiencyPercent: 60 },
      { targetCategoryId: 2, efficiencyPercent: 80 },
      { targetCategoryId: 4, efficiencyPercent: 0 },
      { targetCategoryId: 5, efficiencyPercent: 60 },
      { targetCategoryId: 6, efficiencyPercent: 40 },
    ],
  },
  {
    _id: 4,
    name: 'Especialização',
    description: 'Qualquer habilidade que não se encaixa nas outras categorias.',
    affinities: [
      { targetCategoryId: 1, efficiencyPercent: 40 },
      { targetCategoryId: 2, efficiencyPercent: 60 },
      { targetCategoryId: 3, efficiencyPercent: 80 },
      { targetCategoryId: 5, efficiencyPercent: 80 },
      { targetCategoryId: 6, efficiencyPercent: 60 },
    ],
  },
  {
    _id: 5,
    name: 'Manipulação',
    description: 'Controla pessoas ou objetos com aura.',
    affinities: [
      { targetCategoryId: 1, efficiencyPercent: 60 },
      { targetCategoryId: 2, efficiencyPercent: 40 },
      { targetCategoryId: 3, efficiencyPercent: 60 },
      { targetCategoryId: 4, efficiencyPercent: 0 },
      { targetCategoryId: 6, efficiencyPercent: 80 },
    ],
  },
  {
    _id: 6,
    name: 'Emissão',
    description: 'Separa a aura do corpo e a dispara.',
    affinities: [
      { targetCategoryId: 1, efficiencyPercent: 80 },
      { targetCategoryId: 2, efficiencyPercent: 60 },
      { targetCategoryId: 3, efficiencyPercent: 40 },
      { targetCategoryId: 4, efficiencyPercent: 0 },
      { targetCategoryId: 5, efficiencyPercent: 80 },
    ],
  },
];

const AFFILIATIONS: AffiliationDoc[] = [
  { _id: 1, name: 'Associação Hunter', type: 'Organização', description: 'Entidade que licencia e organiza os Hunters', locationIds: [9] },
  { _id: 2, name: 'Trupe Fantasma', type: 'Gangue', description: 'Gangue de ladrões de classe A, conhecida como Aranha', locationIds: [5] },
  { _id: 3, name: 'Família Zoldyck', type: 'Família', description: 'Família de assassinos profissionais', locationIds: [2, 3] },
  { _id: 4, name: 'Formigas Quimera', type: 'Espécie', description: 'Espécie que evolui ao devorar outras espécies', locationIds: [6, 7] },
  { _id: 5, name: 'Clã Kurta', type: 'Clã', description: 'Povo de olhos escarlates dizimado pela Trupe Fantasma', locationIds: [4] },
  { _id: 6, name: 'Família Nostrade', type: 'Máfia', description: 'Família mafiosa fundada por Light Nostrade', locationIds: [] },
];

const CHARACTERS: CharacterDoc[] = [
  {
    _id: 1,
    firstName: 'Gon',
    lastName: 'Freecss',
    nicknames: [],
    birthDate: '1987-05-05',
    sex: 'Masculino',
    isAlive: true,
    birthplaceId: 1,
    nenCategories: [{ categoryId: 1, affinityType: 'Principal' }],
    affiliations: [{ affiliationId: 1, role: 'Hunter', joinedArcId: 1, leftArcId: null }],
    arcIds: [1, 2, 3, 4, 5, 6, 7],
    abilities: [
      {
        name: 'Jajanken',
        description: 'Golpe inspirado no pedra-papel-tesoura: pedra é um soco de Intensificação, tesoura uma lâmina de Transmutação e papel um disparo de Emissão',
        debutArcId: 4,
        isNen: true,
        hatsuType: 'Ataque',
        auraCost: 3,
        categoryIds: [1, 2, 6],
        conditions: [
          { description: 'Recitar o canto do pedra-papel-tesoura antes do golpe', type: 'Gatilho' },
          { description: 'Concentrar a aura leva tempo e deixa a guarda aberta', type: 'Restrição' },
        ],
      },
      {
        name: 'Transformação por Restrição',
        description: 'Por um juramento feito em desespero, Gon envelhece até a idade capaz de vencer Neferpitou e libera todo o seu potencial',
        debutArcId: 5,
        isNen: true,
        hatsuType: 'Estado ativado',
        auraCost: 5,
        categoryIds: [1],
        conditions: [
          { description: 'Entrega todo o potencial de Nen em troca do poder imediato', type: 'Custo' },
        ],
      },
    ],
    items: [
      {
        name: 'Vara de Pescar',
        description: 'Vara de pesca telescópica que Gon usa como arma desde o Exame Hunter',
        isNen: false,
        conjuredBy: null,
        debutArcId: 1,
      },
    ],
  },
  {
    _id: 2,
    firstName: 'Killua',
    lastName: 'Zoldyck',
    nicknames: ['Kil'],
    birthDate: '1987-07-07',
    sex: 'Masculino',
    isAlive: true,
    birthplaceId: 2,
    nenCategories: [
      { categoryId: 2, affinityType: 'Principal' },
      { categoryId: 1, affinityType: 'Secundária' },
    ],
    affiliations: [
      { affiliationId: 3, role: 'Herdeiro', joinedArcId: 1, leftArcId: null },
      { affiliationId: 1, role: 'Hunter', joinedArcId: 4, leftArcId: null },
    ],
    arcIds: [1, 2, 3, 4, 5, 6, 7],
    abilities: [
      {
        name: 'Palma Relâmpago',
        description: 'Eletrocuta o alvo ao tocá-lo com as duas palmas',
        debutArcId: 4,
        isNen: true,
        hatsuType: 'Ataque',
        auraCost: 2,
        categoryIds: [2],
        conditions: [{ description: 'Tocar o alvo com as duas palmas', type: 'Gatilho' }],
      },
      {
        name: 'Raio',
        description: 'Salta sobre o alvo e dispara um raio pelos dedos, paralisando-o por alguns instantes',
        debutArcId: 5,
        isNen: true,
        hatsuType: 'Ataque',
        auraCost: 2,
        categoryIds: [2],
        conditions: [],
      },
      {
        name: 'Velocidade Divina',
        description: 'Carrega o corpo de eletricidade para reagir sozinho a estímulos e se mover na velocidade do raio',
        debutArcId: 5,
        isNen: true,
        hatsuType: 'Estado ativado',
        auraCost: 4,
        categoryIds: [2],
        conditions: [{ description: 'Gasta a eletricidade acumulada, que precisa ser recarregada', type: 'Custo' }],
      },
      {
        name: 'Eco Rítmico',
        description: 'Técnica de assassino: passos em ritmo variado criam imagens residuais para confundir o adversário',
        debutArcId: 1,
        isNen: false,
        hatsuType: null,
        auraCost: null,
        categoryIds: [],
        conditions: [],
      },
    ],
    items: [
      { name: 'Skate', description: 'Skate amarelo que Killua levou ao seu primeiro Exame Hunter', isNen: false, conjuredBy: null, debutArcId: 1 },
      { name: 'Ioiôs', description: 'Dois ioiôs de liga metálica de 50 kg cada, presente de Milluki', isNen: false, conjuredBy: null, debutArcId: 2 },
      { name: 'Colar do Paladino', description: 'Carta de Greed Island que vira um colar e anula maldições', isNen: true, conjuredBy: null, debutArcId: 4 },
    ],
  },
  {
    _id: 3,
    firstName: 'Kurapika',
    lastName: null,
    nicknames: ['Bastardo das Correntes', 'Rato'],
    birthDate: '1982-04-04',
    sex: 'Masculino',
    isAlive: true,
    birthplaceId: 4,
    nenCategories: [
      { categoryId: 3, affinityType: 'Principal' },
      { categoryId: 4, affinityType: 'Secundária' },
    ],
    affiliations: [
      { affiliationId: 1, role: 'Lista Negra', joinedArcId: 1, leftArcId: null },
      { affiliationId: 5, role: 'Último sobrevivente', joinedArcId: 1, leftArcId: null },
      { affiliationId: 6, role: 'Subchefe', joinedArcId: 3, leftArcId: null },
    ],
    arcIds: [1, 2, 3, 4, 6, 7],
    abilities: [
      {
        name: 'Corrente da Cura',
        description: 'Corrente do polegar com uma cruz na ponta que cura ferimentos usando Intensificação',
        debutArcId: 3,
        isNen: true,
        hatsuType: 'Objeto materializado',
        auraCost: 2,
        categoryIds: [3, 1],
        conditions: [{ description: 'Cura ferimentos graves só com os olhos escarlates', type: 'Restrição' }],
      },
      {
        name: 'Corrente Rabdomante',
        description: 'Corrente do anelar com um peso na ponta, usada como pêndulo para encontrar pessoas e detectar mentiras',
        debutArcId: 3,
        isNen: true,
        hatsuType: 'Objeto materializado',
        auraCost: 1,
        categoryIds: [3],
        conditions: [],
      },
      {
        name: 'Corrente Prisão',
        description: 'Corrente do dedo médio que prende o alvo e o força ao estado de Zetsu, anulando o seu Nen',
        debutArcId: 3,
        isNen: true,
        hatsuType: 'Objeto materializado',
        auraCost: 3,
        categoryIds: [3],
        conditions: [{ description: 'Só pode ser usada contra membros da Trupe Fantasma; em outro alvo, Kurapika morre', type: 'Juramento' }],
      },
      {
        name: 'Corrente do Julgamento',
        description: 'Corrente do mínimo que crava uma lâmina no coração do alvo e impõe uma regra; quebrá-la mata o alvo',
        debutArcId: 3,
        isNen: true,
        hatsuType: 'Objeto materializado',
        auraCost: 3,
        categoryIds: [3],
        conditions: [],
      },
      {
        name: 'Corrente Ladra',
        description: 'Corrente do indicador com ponta de seringa que drena a aura do alvo e rouba uma habilidade de Nen',
        debutArcId: 7,
        isNen: true,
        hatsuType: 'Objeto materializado',
        auraCost: 3,
        categoryIds: [3],
        conditions: [],
      },
      {
        name: 'Tempo do Imperador',
        description: 'Ao ativar os olhos escarlates, vira especialista e usa as seis categorias com 100% de eficiência',
        debutArcId: 3,
        isNen: true,
        hatsuType: 'Estado ativado',
        auraCost: 5,
        categoryIds: [4],
        conditions: [
          { description: 'Só com os olhos escarlates ativos', type: 'Gatilho' },
          { description: 'Cada segundo de uso custa uma hora de vida', type: 'Custo' },
        ],
      },
    ],
    items: [
      { name: 'Corrente do Polegar', description: 'Corrente com uma cruz na ponta, ligada ao polegar direito', isNen: true, conjuredBy: 'Corrente da Cura', debutArcId: 3 },
      { name: 'Corrente do Indicador', description: 'Corrente com ponta de seringa, ligada ao indicador direito', isNen: true, conjuredBy: 'Corrente Ladra', debutArcId: 7 },
      { name: 'Corrente do Médio', description: 'Corrente com um gancho na ponta, ligada ao dedo médio direito', isNen: true, conjuredBy: 'Corrente Prisão', debutArcId: 3 },
      { name: 'Corrente do Anelar', description: 'Corrente com um peso em forma de bola, ligada ao anelar direito', isNen: true, conjuredBy: 'Corrente Rabdomante', debutArcId: 3 },
      { name: 'Corrente do Mínimo', description: 'Corrente com uma lâmina na ponta, ligada ao mínimo direito', isNen: true, conjuredBy: 'Corrente do Julgamento', debutArcId: 3 },
      { name: 'Espadas de Madeira', description: 'Par de bokken que Kurapika usa no Exame Hunter', isNen: false, conjuredBy: null, debutArcId: 1 },
    ],
  },
  {
    _id: 4,
    firstName: 'Leorio',
    lastName: 'Paradinight',
    nicknames: ['Javali', 'Loradio', 'Rioleo'],
    birthDate: '1980-03-03',
    sex: 'Masculino',
    isAlive: true,
    birthplaceId: null,
    nenCategories: [{ categoryId: 6, affinityType: 'Principal' }],
    affiliations: [{ affiliationId: 1, role: 'Hunter', joinedArcId: 1, leftArcId: null }],
    arcIds: [1, 2, 3, 4, 6, 7],
    abilities: [
      {
        name: 'Soco Remoto',
        description: 'Golpeia uma superfície e emite a aura por ela até um portal, de onde sai um soco no alvo à distância',
        debutArcId: 6,
        isNen: true,
        hatsuType: 'Ataque',
        auraCost: 2,
        categoryIds: [6],
        conditions: [{ description: 'Golpear uma superfície próxima para abrir o portal', type: 'Gatilho' }],
      },
    ],
    items: [
      { name: 'Canivete', description: 'Canivete que Leorio carrega desde o Exame Hunter', isNen: false, conjuredBy: null, debutArcId: 1 },
    ],
  },
  {
    _id: 5,
    firstName: 'Hisoka',
    lastName: 'Morow',
    nicknames: ['Ceifador', 'O Mágico'],
    birthDate: '1972-06-06',
    sex: 'Masculino',
    isAlive: true,
    birthplaceId: null,
    nenCategories: [{ categoryId: 2, affinityType: 'Principal' }],
    affiliations: [
      { affiliationId: 1, role: 'Hunter', joinedArcId: 1, leftArcId: null },
      { affiliationId: 2, role: 'Membro nº 4', joinedArcId: 1, leftArcId: 3 },
    ],
    arcIds: [1, 2, 3, 4, 5, 6, 7],
    abilities: [
      {
        name: 'Bungee Gum',
        description: 'Dá à aura as propriedades da borracha e do chiclete: estica, encolhe e gruda',
        debutArcId: 2,
        isNen: true,
        hatsuType: 'Propriedade da aura',
        auraCost: 1,
        categoryIds: [2],
        conditions: [],
      },
      {
        name: 'Textura Surpresa',
        description: 'Aplica aura numa superfície lisa, como papel ou pano, para mudar a aparência dela e enganar',
        debutArcId: 2,
        isNen: true,
        hatsuType: 'Propriedade da aura',
        auraCost: 1,
        categoryIds: [3],
        conditions: [{ description: 'Um toque revela a textura falsa', type: 'Restrição' }],
      },
    ],
    items: [
      { name: 'Cartas de Baralho', description: 'Cartas comuns que Hisoka reforça com aura e usa como lâminas', isNen: false, conjuredBy: null, debutArcId: 1 },
    ],
  },
  {
    _id: 6,
    firstName: 'Illumi',
    lastName: 'Zoldyck',
    nicknames: ['Gittarackur', 'Illu'],
    birthDate: null,
    sex: 'Masculino',
    isAlive: true,
    birthplaceId: 2,
    nenCategories: [{ categoryId: 5, affinityType: 'Principal' }],
    affiliations: [
      { affiliationId: 3, role: 'Assassino', joinedArcId: 1, leftArcId: null },
      { affiliationId: 1, role: 'Hunter', joinedArcId: 1, leftArcId: null },
    ],
    arcIds: [1, 3, 5, 6, 7],
    abilities: [
      {
        name: 'Alteração Corporal',
        description: 'Agulhas cravadas no próprio corpo mudam o rosto, o corpo e a cor da pele',
        debutArcId: 1,
        isNen: true,
        hatsuType: 'Controle',
        auraCost: 2,
        categoryIds: [5],
        conditions: [{ description: 'As agulhas ficam no corpo; tirá-las desfaz a mudança', type: 'Restrição' }],
      },
      {
        name: 'Feitiço Hipnótico',
        description: 'Uma agulha no cérebro do alvo o condiciona a seguir ordens prévias',
        debutArcId: 1,
        isNen: true,
        hatsuType: 'Controle',
        auraCost: 2,
        categoryIds: [5],
        conditions: [{ description: 'A agulha precisa ficar cravada no cérebro do alvo', type: 'Restrição' }],
      },
      {
        name: 'Controle de Cadáveres',
        description: 'Agulhas cravadas na cabeça de mortos permitem controlá-los, até para falar e dirigir',
        debutArcId: 3,
        isNen: true,
        hatsuType: 'Controle',
        auraCost: 3,
        categoryIds: [5],
        conditions: [
          { description: 'Só funciona em pessoas mortas', type: 'Restrição' },
          { description: 'Cravar várias agulhas na cabeça', type: 'Gatilho' },
        ],
      },
      {
        name: 'Pessoas-Agulha',
        description: 'Uma agulha carregada de aura no crânio tira a consciência do alvo, que cumpre uma ordem até morrer',
        debutArcId: 6,
        isNen: true,
        hatsuType: 'Controle',
        auraCost: 4,
        categoryIds: [5],
        conditions: [{ description: 'Cravar no crânio uma agulha carregada de aura', type: 'Gatilho' }],
      },
    ],
    items: [
      { name: 'Agulhas', description: 'Agulhas de cabeça redonda que Illumi usa em todas as suas habilidades', isNen: false, conjuredBy: null, debutArcId: 1 },
    ],
  },
  {
    _id: 7,
    firstName: 'Chrollo',
    lastName: 'Lucilfer',
    nicknames: ['Chro', 'Danchou'],
    birthDate: null,
    sex: 'Masculino',
    isAlive: true,
    birthplaceId: 5,
    nenCategories: [{ categoryId: 4, affinityType: 'Principal' }],
    affiliations: [{ affiliationId: 2, role: 'Líder', joinedArcId: 1, leftArcId: null }],
    arcIds: [2, 3, 4, 5, 6, 7],
    abilities: [
      {
        name: 'Caçador de Habilidades',
        description: 'Rouba habilidades de Nen e as guarda no livro Segredo do Ladrão; usa uma de cada vez, com o livro aberto',
        debutArcId: 3,
        isNen: true,
        hatsuType: 'Objeto materializado',
        auraCost: 2,
        categoryIds: [4],
        conditions: [
          { description: 'Ver a habilidade sendo usada', type: 'Restrição' },
          { description: 'Fazer perguntas sobre a habilidade e ouvir a resposta', type: 'Restrição' },
          { description: 'O dono põe a mão na capa do livro', type: 'Restrição' },
          { description: 'Cumprir as três condições em até uma hora', type: 'Restrição' },
        ],
      },
      {
        name: 'Pano Fun Fun',
        description: 'Habilidade roubada de Owl: um pano que encolhe o que cobrir, até um carro',
        debutArcId: 3,
        isNen: true,
        hatsuType: 'Objeto materializado',
        auraCost: 2,
        categoryIds: [3],
        conditions: [],
      },
    ],
    items: [
      { name: 'Segredo do Ladrão', description: 'Livro materializado que guarda as habilidades roubadas, uma por página', isNen: true, conjuredBy: 'Caçador de Habilidades', debutArcId: 3 },
    ],
  },
  {
    _id: 8,
    firstName: 'Isaac',
    lastName: 'Netero',
    nicknames: [],
    birthDate: null,
    sex: 'Masculino',
    isAlive: false,
    birthplaceId: null,
    nenCategories: [{ categoryId: 1, affinityType: 'Principal' }],
    affiliations: [{ affiliationId: 1, role: 'Presidente', joinedArcId: 1, leftArcId: 5 }],
    arcIds: [1, 2, 4, 5],
    abilities: [
      {
        name: 'Bodhisattva Guanyin de Cem Formas',
        description: 'Invoca atrás de si uma estátua gigante de Guanyin com muitos braços, que golpeia quando Netero junta as mãos em prece',
        debutArcId: 5,
        isNen: true,
        hatsuType: 'Ataque',
        auraCost: 5,
        categoryIds: [1, 6, 5],
        conditions: [{ description: 'Juntar as mãos em prece antes de cada golpe', type: 'Gatilho' }],
      },
    ],
    items: [
      { name: 'Camisa do Coração', description: 'Camisa com o kanji 心 (coração) que Netero veste quando luta a sério', isNen: false, conjuredBy: null, debutArcId: 5 },
    ],
  },
  {
    _id: 9,
    firstName: 'Neferpitou',
    lastName: null,
    nicknames: ['Pitou'],
    birthDate: null,
    sex: null,
    isAlive: false,
    birthplaceId: 6,
    nenCategories: [{ categoryId: 4, affinityType: 'Principal' }],
    affiliations: [{ affiliationId: 4, role: 'Guarda Real', joinedArcId: 5, leftArcId: 5 }],
    arcIds: [5],
    abilities: [
      {
        name: 'Doutor Blythe',
        description: 'Boneco gigante materializado que opera e cura ferimentos graves',
        debutArcId: 5,
        isNen: true,
        hatsuType: 'Objeto materializado',
        auraCost: 4,
        categoryIds: [],
        conditions: [{ description: 'Neferpitou não pode se afastar enquanto o boneco opera', type: 'Restrição' }],
      },
      {
        name: 'Marionetista',
        description: 'Prende um marionete ao alvo e o controla por completo, até fazê-lo falar e usar Nen',
        debutArcId: 5,
        isNen: true,
        hatsuType: 'Controle',
        auraCost: 3,
        categoryIds: [5],
        conditions: [{ description: 'Prender o marionete ao alvo', type: 'Gatilho' }],
      },
      {
        name: 'Terpsichora',
        description: 'Bailarina monstruosa ligada ao corpo de Neferpitou por fios, que o move como uma marionete em combate',
        debutArcId: 5,
        isNen: true,
        hatsuType: 'Estado ativado',
        auraCost: 4,
        categoryIds: [],
        conditions: [],
      },
    ],
    items: [],
  },
];

const FIGHTS: FightDoc[] = [
  { _id: 1, fighterAId: 5, fighterBId: 1, winnerId: 5, locationId: 8, foughtOn: '1999-07-10', durationMinutes: 10 },
  { _id: 2, fighterAId: 1, fighterBId: 9, winnerId: 1, locationId: 7, foughtOn: '2000-07-15', durationMinutes: 15 },
  { _id: 3, fighterAId: 7, fighterBId: 5, winnerId: 7, locationId: 8, foughtOn: '2001-07-21', durationMinutes: 60 },
];

const PORTRAIT_FILES: { characterId: number; file: string }[] = [
  { characterId: 1, file: 'gon-freecss.jpg' },
  { characterId: 2, file: 'killua-zoldyck.jpg' },
  { characterId: 3, file: 'kurapika.jpg' },
  { characterId: 4, file: 'leorio-paradinight.jpg' },
  { characterId: 5, file: 'hisoka-morow.jpg' },
  { characterId: 6, file: 'illumi-zoldyck.jpg' },
  { characterId: 7, file: 'chrollo-lucilfer.jpg' },
  { characterId: 8, file: 'isaac-netero.jpg' },
  { characterId: 9, file: 'neferpitou.jpg' },
];

const MIME_TYPES: Record<string, CharacterPortraitDoc['mimeType']> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
};

const portraitValidator = {
  $jsonSchema: {
    bsonType: 'object',
    required: ['_id', 'content', 'mimeType'],
    properties: {
      _id: { bsonType: ['int', 'long', 'double'] },
      content: { bsonType: 'binData' },
      mimeType: { enum: ['image/jpeg', 'image/png', 'image/webp'] },
    },
  },
};

export async function ensureCollectionsAndIndexes(db: Db) {
  const existing = new Set((await db.listCollections().toArray()).map((c) => c.name));

  if (!existing.has('character_portraits')) {
    await db.createCollection('character_portraits', { validator: portraitValidator });
  } else {
    await db.command({ collMod: 'character_portraits', validator: portraitValidator });
  }

  await Promise.all([
    db.collection<LocationDoc>('locations').createIndex({ name: 1 }, { unique: true }),
    db.collection<ArcDoc>('arcs').createIndex({ name: 1 }, { unique: true }),
    db.collection<NenCategoryDoc>('nen_categories').createIndex({ name: 1 }, { unique: true }),
    db.collection<AffiliationDoc>('affiliations').createIndex({ name: 1 }, { unique: true }),
    db.collection<CharacterDoc>('characters').createIndex({ firstName: 1, lastName: 1 }, { unique: true }),
    db
      .collection<CharacterDoc>('characters')
      .createIndex(
        { 'abilities.name': 1 },
        { unique: true, partialFilterExpression: { 'abilities.name': { $type: 'string' } } },
      ),
  ]);
}

async function upsertById<T extends { _id: number }>(db: Db, name: string, docs: T[]) {
  const col = db.collection<T>(name);
  await Promise.all(
    docs.map((doc) =>
      col.replaceOne({ _id: doc._id } as never, doc, { upsert: true }),
    ),
  );
}

export async function seedPortraits(db: Db, portraitsDir = join(import.meta.dirname, '../../frontend/public/characters')) {
  const col = db.collection<CharacterPortraitDoc>('character_portraits');
  await Promise.all(
    PORTRAIT_FILES.map(async ({ characterId, file }) => {
      const content = new Binary(await readFile(join(portraitsDir, file)));
      const mimeType = MIME_TYPES[extname(file)];
      await col.replaceOne({ _id: characterId }, { content, mimeType }, { upsert: true });
    }),
  );
}

export async function seedDatabase(db: Db, portraitsDir?: string) {
  await ensureCollectionsAndIndexes(db);

  await Promise.all([
    upsertById(db, 'locations', LOCATIONS),
    upsertById(db, 'arcs', ARCS),
    upsertById(db, 'nen_categories', NEN_CATEGORIES),
    upsertById(db, 'affiliations', AFFILIATIONS),
    upsertById(db, 'characters', CHARACTERS),
    upsertById(db, 'fights', FIGHTS),
  ]);

  await seedPortraits(db, portraitsDir);

  const maxCharacter = await db
    .collection<CharacterDoc>('characters')
    .find({}, { projection: { _id: 1 } })
    .sort({ _id: -1 })
    .limit(1)
    .toArray();
  const maxId = Math.max(9, maxCharacter[0]?._id ?? 9);

  await db
    .collection<CounterDoc>('counters')
    .updateOne({ _id: 'characters' }, { $set: { seq: maxId } }, { upsert: true });
}
