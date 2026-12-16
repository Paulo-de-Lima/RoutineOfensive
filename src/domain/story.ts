/**
 * Jornada: a história do app. Cada capítulo é liberado ao alcançar um nível,
 * ou seja, pelo XP acumulado. Como o XP é derivado dos registros, a jornada
 * avança (e nunca é "comprada") só com metas e tarefas cumpridas.
 */
import type { IconName } from '@/lib/icons'
import { totalXpForLevel } from './xp'

export interface Chapter {
  /** 1, 2, 3… */
  n: number
  title: string
  /** Lugar da mata onde o capítulo acontece. */
  place: string
  icon: IconName
  /** Nível em que o capítulo é liberado. */
  level: number
  /** Cor do capítulo — a mata ganha cor conforme a jornada avança. */
  hue: string
  paragraphs: string[]
  /** O que o capítulo ensina, em uma frase. */
  lesson: string
}

export const CHAPTERS: Chapter[] = [
  {
    n: 1,
    level: 1,
    title: 'A brasa no escuro',
    place: 'Borda da Mata Cinzenta',
    icon: 'flame',
    hue: '#8a8f86',
    paragraphs: [
      'A mata já foi a coisa mais barulhenta do mundo. Agora ela é cinza. Uma névoa grossa, que os bichos chamam de Depois-eu-faço, desceu sobre as árvores e fez tudo esquecer o próprio ritmo. Os rios pararam no meio do caminho. Os pássaros abrem o bico e não lembram a música.',
      'Você chega pela borda, sem saber direito por quê. Entre duas raízes encontra uma filhote de onça, laranja como fim de tarde, encolhida em volta da última brasa acesa da mata. Ela não foge. Só te olha, como quem pergunta se você também vai embora.',
      'Você se abaixa e sopra a brasa. Uma chama pequena, do tamanho de um dedo, se levanta. A filhote encosta o focinho na sua mão. Daqui pra frente, ela vai se chamar Brasa.',
    ],
    lesson: 'Toda jornada começa com uma chama do tamanho de um dedo.',
  },
  {
    n: 2,
    level: 2,
    title: 'Pegadas que brilham',
    place: 'Trilha das Samambaias',
    icon: 'run',
    hue: '#7f9177',
    paragraphs: [
      'Na manhã seguinte você descobre uma coisa estranha: cada passo dado na trilha deixa uma pegada que brilha por um instante. E onde a pegada brilha, a névoa recua um palmo.',
      'Brasa entende antes de você. Ela corre na frente, volta, corre de novo, só para ver as pegadas acenderem. Um palmo não parece nada. Mas no fim do dia, olhando para trás, a trilha inteira está riscada de luz.',
      'A mata não precisava de um incêndio. Precisava de alguém que voltasse amanhã.',
    ],
    lesson: 'Um palmo por dia ainda é caminho.',
  },
  {
    n: 3,
    level: 3,
    title: 'O igarapé parado',
    place: 'Igarapé do Remanso',
    icon: 'swim',
    hue: '#6f9480',
    paragraphs: [
      'O igarapé está liso como vidro. Os peixes dormem em pé dentro da água. Na margem, uma tracajá muito velha, com o casco coberto de musgo, abre um olho só.',
      '— A névoa não chegou de uma vez — diz Vó Tracajá. — Ela chegou no dia em que a mata deixou de repetir as coisas pequenas. A gota que caía da folha, o peixe que subia o rio toda manhã. Ninguém achou importante. Até que nada mais se mexeu.',
      'Ela te pede uma coisa só: tocar a água no mesmo lugar, todos os dias. No terceiro dia aparece um círculo. No quinto, uma correnteza. Quando você vai embora, o igarapé já está cantando de novo.',
    ],
    lesson: 'O que é repetido vira correnteza.',
  },
  {
    n: 4,
    level: 4,
    title: 'A canção esquecida',
    place: 'Galhos do Uirapuru',
    icon: 'music',
    hue: '#5f9a7e',
    paragraphs: [
      'No alto de uma copa mora um uirapuru que esqueceu a própria canção. Ele tenta, desafina e se esconde envergonhado entre as folhas.',
      'Você não sabe cantar como passarinho, mas propõe um trato: uma nota por dia. Só uma. No primeiro dia sai um assobio torto e Brasa rola de rir na grama. No sétimo, já são três notas seguidas. No décimo, a mata inteira para para escutar.',
      'O uirapuru não aprendeu tudo de novo de uma vez. Ele só não parou.',
    ],
    lesson: 'Constância vem antes de intensidade.',
  },
  {
    n: 5,
    level: 5,
    title: 'O que mora na névoa',
    place: 'Vale do Amanhã',
    icon: 'moon',
    hue: '#58937f',
    paragraphs: [
      'Num vale fundo, a névoa fica tão grossa que dá para encostar nela. E de dentro dela sai uma voz macia, cansada, quase gentil.',
      '— Por que tanta pressa? Senta. Descansa. Amanhã você continua.',
      'É o Mapinguari. Grande como uma árvore, feito de fumaça e de musgo cinza, com um olho só que pesa como sono. Ele não ataca. Só oferece. Brasa rosna baixinho, pela primeira vez. Você sente vontade de sentar, e quase senta. Então sente a chama esquentando na sua mão e dá mais um passo.',
    ],
    lesson: 'O maior inimigo da rotina fala baixinho e promete “amanhã”.',
  },
  {
    n: 6,
    level: 6,
    title: 'A clareira dos vaga-lumes',
    place: 'Clareira dos Vaga-lumes',
    icon: 'sparkles',
    hue: '#4f9a78',
    paragraphs: [
      'Na clareira, cada vaga-lume guarda um dia da sua caminhada. Os dias bons brilham forte. Tem um, lá no canto, que brilha fraquinho: o dia em que você não conseguiu.',
      'Você fica olhando para ele com vergonha. Mas Brasa se deita do lado do vaga-lume fraco e o esquenta com o próprio corpo. Ele não apaga.',
      'Uma velha coruja, do galho de cima, resume tudo: — Um dia perdido é um tropeço. Dois seguidos é que viram estrada. Não perca dois.',
    ],
    lesson: 'Errar um dia acontece. O segredo é não errar dois seguidos.',
  },
  {
    n: 7,
    level: 7,
    title: 'A ponte de cipó',
    place: 'Desfiladeiro do Eco',
    icon: 'mountain',
    hue: '#47a072',
    paragraphs: [
      'Entre dois paredões de pedra existe uma ponte velha de cipó. Lá embaixo, o rio parece uma linha. Brasa trava na primeira tábua, com as orelhas para trás.',
      'Você não puxa nem empurra. Atravessa primeiro, devagar, nó por nó, e fica do outro lado esperando, com a chama erguida para ela enxergar. Demora. Ela dá um passo, recua, dá outro.',
      'Quando ela finalmente pula para o seu lado, você percebe: as manchas dela ficaram mais escuras e as patas mais grossas. Brasa está crescendo. E você também.',
    ],
    lesson: 'Quem vai na frente mostra que dá.',
  },
  {
    n: 8,
    level: 8,
    title: 'A aldeia que se queimou',
    place: 'Aldeia dos Macacos-prego',
    icon: 'people',
    hue: '#40a56b',
    paragraphs: [
      'Os macacos-prego também quiseram vencer a névoa. Acenderam todas as fogueiras de uma vez, numa noite só, e a aldeia ficou clara como meio-dia. Três dias depois, não sobrava lenha. Agora estão todos jogados nos galhos, exaustos, piores do que antes.',
      'Você senta com eles e mostra sua chama: pequena, quase ridícula perto do que eles fizeram. Mas acesa há semanas.',
      'O chefe da aldeia coça a cabeça por muito tempo. No dia seguinte, eles acendem uma fogueira só. E no outro, de novo.',
    ],
    lesson: 'Pouco todo dia vence muito de vez em quando.',
  },
  {
    n: 9,
    level: 10,
    title: 'O segredo do Mapinguari',
    place: 'Gruta do Musgo',
    icon: 'feather',
    hue: '#3aaa63',
    paragraphs: [
      'O Mapinguari volta, mas dessa vez não oferece descanso. Ele senta na entrada de uma gruta e fala como quem conta uma história antiga.',
      '— Eu fui guardião desta mata. Achei que precisava carregar tudo sozinho, todos os rios, todas as árvores, todos os dias. Um dia não aguentei. Deitei para descansar “só um pouco”. A névoa sou eu, cansado.',
      'Brasa para de rosnar. Pela primeira vez, você não sente raiva dele. Sente outra coisa, parecida com reconhecimento.',
    ],
    lesson: 'Quem tenta carregar tudo de uma vez acaba não carregando nada.',
  },
  {
    n: 10,
    level: 12,
    title: 'Raízes',
    place: 'Debaixo da Mata',
    icon: 'sprout',
    hue: '#33ad5a',
    paragraphs: [
      'Seguindo um tatu por um buraco, você cai num lugar que ninguém visita: debaixo da mata. As raízes de todas as árvores se tocam ali, como uma rede.',
      'E você vê, com os próprios olhos, sua chama viajando pelas raízes. A luz do igarapé chegou à clareira. A canção do uirapuru alimentou a aldeia. Nada do que você fez ficou sozinho.',
      'Brasa encosta a cabeça na raiz e fecha os olhos, ouvindo. Ela entende o que você está começando a entender: cada hábito acende os outros.',
    ],
    lesson: 'Um bom hábito puxa o próximo.',
  },
  {
    n: 11,
    level: 14,
    title: 'A noite mais longa',
    place: 'Coração da Névoa',
    icon: 'zap',
    hue: '#2fae52',
    paragraphs: [
      'Não tem lua nessa noite. A névoa sobe de uma vez, mais densa do que nunca, e cobre tudo o que vocês acenderam. Sua chama treme. Por um momento você pensa que é o fim, que todo aquele esforço foi só para isso.',
      'Então Brasa ruge. Não é um rugido de filhote. É um rugido feito de todos os dias em que você apareceu, até os dias em que não estava com vontade. O som atravessa a mata inteira.',
      'A névoa para. E recua.',
    ],
    lesson: 'Os dias sem vontade são os que mais fortalecem.',
  },
  {
    n: 12,
    level: 16,
    title: 'O despertar da Sumaúma',
    place: 'Sumaúma-Mãe',
    icon: 'tree',
    hue: '#2bb04a',
    paragraphs: [
      'No centro da mata está a Sumaúma-Mãe, a árvore mais alta que existe, cinza desde que a névoa chegou. Você e Brasa encostam a chama no tronco dela.',
      'Primeiro nada acontece. Depois, um estalo lá dentro, como lenha pegando fogo. A luz sobe pelo tronco, se espalha pelos galhos, desce pelas raízes. Em minutos, a mata inteira ganha cor: o verde de verdade, o vermelho das flores, o azul das araras.',
      'Os bichos saem das tocas para ver. Vó Tracajá chora em silêncio na beira do igarapé.',
    ],
    lesson: 'O resultado chega devagar, e depois chega de uma vez.',
  },
  {
    n: 13,
    level: 18,
    title: 'Brasa',
    place: 'Pedra do Sol',
    icon: 'paw',
    hue: '#f08a2b',
    paragraphs: [
      'Brasa não é mais filhote. Do alto da Pedra do Sol, ela é a onça mais bonita que a mata já viu, laranja como incêndio e calma como rio.',
      'Ela pega uma brasa da sua chama com a boca, com todo o cuidado, e acende a própria. Depois deita do seu lado, como sempre fez.',
      'Você entende que agora são dois guardiões. Durante muito tempo você cuidou dela. Daqui pra frente, ela vai cuidar de você também.',
    ],
    lesson: 'Quem cresce junto, sustenta junto.',
  },
  {
    n: 14,
    level: 20,
    title: 'Uma chama para o Mapinguari',
    place: 'Vale do Amanhã',
    icon: 'gratitude',
    hue: '#f57d2a',
    paragraphs: [
      'Você volta ao vale onde tudo ficou mais escuro. O Mapinguari continua lá, menor agora, quase do tamanho de um homem.',
      'Você não traz uma espada. Traz uma chama pequena, igual à primeira, e oferece: — Ninguém precisa carregar a mata inteira. Só um pouco, todo dia. E de vez em quando, descansar de verdade.',
      'Ele pega a chama com as mãos de musgo. A fumaça vai saindo do corpo dele como poeira sacudida. Ele vira o guardião dos dias de folga: aqueles em que a mata descansa sem esquecer quem é.',
    ],
    lesson: 'Descansar faz parte do caminho, desde que você volte depois.',
  },
  {
    n: 15,
    level: 25,
    title: 'Fogo-Manso',
    place: 'A Mata Inteira',
    icon: 'sun',
    hue: '#f2a600',
    paragraphs: [
      'A mata agora tem um nome novo: Fogo-Manso. Não é fogo que destrói. É fogo que aquece, acende de manhã e fica aceso.',
      'A névoa não sumiu para sempre. Ela nunca some. Ela volta devagarinho para qualquer canto onde ninguém aparece. Mas agora todo bicho sabe o que fazer: tocar a água, cantar uma nota, dar um passo, todo dia.',
      'Você olha para tudo isso e percebe que a jornada não tinha um fim. Ela era a própria rotina.',
    ],
    lesson: 'A chegada não é um lugar. É um jeito de caminhar.',
  },
  {
    n: 16,
    level: 30,
    title: 'Lenda',
    place: 'Em volta da fogueira',
    icon: 'crown',
    hue: '#e24d8b',
    paragraphs: [
      'Muitas estações depois, Brasa tem os próprios filhotes. À noite, em volta da fogueira, eles pedem sempre a mesma história.',
      '— Era uma vez uma mata cinza — começa Brasa. — E alguém que chegou sem saber por quê, soprou uma brasa e voltou no dia seguinte. E no outro. E no outro.',
      'Os filhotes perguntam se essa pessoa era muito forte. Brasa sorri de canto, do jeito que só onça sabe. — Não. Ela só não desistiu. Amanhã a chama acende de novo. E você vai estar lá.',
    ],
    lesson: 'Lendas são feitas de dias comuns repetidos.',
  },
]

export interface StoryProgress {
  /** Capítulos liberados (sempre ao menos o primeiro). */
  unlocked: number
  current: Chapter
  next: Chapter | null
  /** Progresso de XP rumo ao próximo capítulo (0–1). */
  progress: number
  xpToNext: number
}

export function chapterXp(ch: Chapter): number {
  return totalXpForLevel(ch.level)
}

export function storyProgress(totalXp: number): StoryProgress {
  const unlocked = Math.max(1, CHAPTERS.filter((c) => totalXp >= chapterXp(c)).length)
  const current = CHAPTERS[unlocked - 1]
  const next = CHAPTERS[unlocked] ?? null
  if (!next) return { unlocked, current, next, progress: 1, xpToNext: 0 }
  const from = chapterXp(current)
  const to = chapterXp(next)
  return { unlocked, current, next, progress: Math.min(1, (totalXp - from) / (to - from)), xpToNext: Math.max(0, to - totalXp) }
}

/** Capítulo liberado exatamente ao chegar neste nível (para a comemoração). */
export function chapterForLevel(level: number): Chapter | null {
  return CHAPTERS.find((c) => c.level === level) ?? null
}

/** Capítulos liberados ao passar de `fromLevel` para `toLevel`. */
export function chaptersBetween(fromLevel: number, toLevel: number): Chapter[] {
  return CHAPTERS.filter((c) => c.level > fromLevel && c.level <= toLevel)
}
