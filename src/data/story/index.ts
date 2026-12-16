import type { Language } from '../../types/game';
import { STORY_CA } from './ca';
import { STORY_ES } from './es';

export function storyPuzzles(lang: Language) {
  return lang === 'ca' ? STORY_CA : STORY_ES;
}

export const chapters = {
  es: [
    {
      title: 'El puerto',
      intro: 'Una ráfaga ha arrancado seis páginas del periódico. La primera ondea en el mástil de un velero.',
      headline: 'Un palomo al rescate',
      article: 'El farero vio un pañuelo rojo sobre las olas. Era nuestro repartidor, que volvió a tierra con una página empapada y ganas de seguir buscando.',
    },
    {
      title: 'La Boqueria',
      intro: 'El viento huele a fruta. Alguien ha envuelto cuatro peras en la página de noticias.',
      headline: 'Noticias a peso',
      article: 'La frutera ha cambiado una bolsa de papel por cuatro peras. Se ha quedado con la fruta y nos ha devuelto las noticias, con una pequeña mancha de zumo.',
    },
    {
      title: 'El Gótico',
      intro: 'Algo blanco asoma entre las piedras del puente del Bisbe. Las campanas acaban de dar las doce.',
      headline: 'El secreto de la gárgola',
      article: 'La página de cultura pasó la mañana en la boca de una gárgola. Por suerte, la piedra es menos testaruda que nuestro mensajero.',
    },
    {
      title: 'El teatro',
      intro: 'Se abre el telón. Un actor está leyendo su papel y ese papel nos resulta familiar.',
      headline: 'Un estreno de altos vuelos',
      article: 'En mitad del segundo acto, un palomo bajó del gallinero y se llevó el guion. El público lo despidió con una ovación de pie.',
    },
    {
      title: 'El parque',
      intro: 'Entre los mosaicos del Park Güell hay un barco de papel. Tiene la sección de deportes en la vela.',
      headline: 'Regata en la fuente',
      article: 'Un barquito de papel dio tres vueltas a la fuente antes de encallar en el mosaico. Su capitán de plumas lo desdobló con mucho cuidado.',
    },
    {
      title: 'El observatorio',
      intro: 'Cae la noche en el Tibidabo. Hay una hoja atrapada en la cúpula del observatorio.',
      headline: 'La última hoja toca el cielo',
      article: 'La astrónoma giró la cúpula un poquito y el viento hizo el resto. Al amanecer, la imprenta del barrio ya olía otra vez a tinta fresca.',
    },
  ],
  ca: [
    {
      title: 'El port',
      intro: 'Una ventada ha arrencat sis pàgines del diari. La primera oneja al pal d’un veler.',
      headline: 'Un colom al rescat',
      article: 'El faroner va veure un mocador vermell damunt les onades. Era el nostre repartidor, que va tornar a terra amb una pàgina xopa i ganes de seguir buscant.',
    },
    {
      title: 'La Boqueria',
      intro: 'El vent fa olor de fruita. Algú ha embolicat quatre peres amb la pàgina de notícies.',
      headline: 'Notícies a pes',
      article: 'La fruitera ha canviat una bossa de paper per quatre peres. S’ha quedat la fruita i ens ha tornat les notícies, amb una petita taca de suc.',
    },
    {
      title: 'El Gòtic',
      intro: 'Una punta blanca treu el nas entre les pedres del pont del Bisbe. Tot just han tocat les dotze.',
      headline: 'El secret de la gàrgola',
      article: 'La pàgina de cultura ha passat el matí a la boca d’una gàrgola. Sort que la pedra és menys tossuda que el nostre missatger.',
    },
    {
      title: 'El teatre',
      intro: 'S’aixeca el teló. Un actor està llegint el seu paper i aquest paper ens és ben familiar.',
      headline: 'Una estrena d’altura',
      article: 'En ple segon acte, un colom va baixar del galliner i es va endur el guió. El públic el va acomiadar amb una ovació dempeus.',
    },
    {
      title: 'El parc',
      intro: 'Entre els mosaics del Park Güell hi ha un vaixell de paper. A la vela hi duu la crònica esportiva.',
      headline: 'Regata a la font',
      article: 'Un vaixell de paper va fer tres voltes a la font abans d’encallar al mosaic. El seu capità de plomes el va desplegar amb tota la cura del món.',
    },
    {
      title: 'L’observatori',
      intro: 'Es fa de nit al Tibidabo. Hi ha un full atrapat a la cúpula de l’observatori.',
      headline: 'L’últim full toca el cel',
      article: 'L’astrònoma va girar una mica la cúpula i el vent va fer la resta. A trenc d’alba, la impremta del barri ja tornava a fer olor de tinta fresca.',
    },
  ],
};
