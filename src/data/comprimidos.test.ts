import { describe, expect, it } from 'vitest';
import { normalizeToInputLetters as letters } from '../lib/gameEngine';
import { creditOf } from '../lib/credit';
import { compile } from './anthology/notation';
import comprimidos from './anthology/comprimidos';
import primeros from './anthology/primeros';
import { films } from './cine';
import { historical } from './historical';

const added = compile('es', comprimidos, 3000);
const words = (text: string) => text.split(/[^\p{L}\p{N}]+/u).map(letters).filter(w => w.length > 3);

describe('jeroglíficos comprimidos', () => {
  it('se leen tal como se escriben, y ni la pregunta ni la pista dicen la solución', () => {
    for (const p of added) {
      expect(letters(p.reading), p.answer).toBe(letters(p.answer));
      const answer = new Set(words(p.answer));
      expect(words(p.clue + ' ' + p.extraHint).filter(w => answer.has(w)), p.answer).toEqual([]);
      expect(p.clue, p.answer).toMatch(/\?$/);
    }
  });

  it('no repiten solución ni dibujo de ninguna otra parte del juego', () => {
    const rest = [...historical, ...films, ...compile('es', primeros, 2000)];
    const answers = [...added, ...rest].map(p => letters(p.answer));
    expect(answers.filter((a, i) => answers.indexOf(a) !== i)).toEqual([]);
    const scenes = added.map(p => JSON.stringify(p.scene));
    expect(scenes.filter((s, i) => scenes.indexOf(s) !== i)).toEqual([]);
  });

  it('todos citan la revista y la página de donde salen', () => {
    for (const p of added) {
      expect(p.source?.url, p.answer).toMatch(/^https:\/\/archive\.org\/details\/(?:Caras_y_Caretas_Buenos_Aires_19(?:0[0-6]|1[4-6])-\d\d-\d\d_N_\d+|MundoUruguayo\d{3}|ElDiaDePalencia_0\d{4}_1899\d{4}|PBT_19\d{6}N\d{3}|ElPorvenirSegoviano_Segovia_(?:I_0|IV_1|V_1|VII_2)\d{3}_(?:1899|190[235])\d{4}|ElAdelantado_Segovia_00\d{3}_190[1-3]\d{4}|Diario_del_Comercio_Tarragona_(?:III_00\d{3}_1897|IV_00\d{3}_1898)\d{4}|LosDebates_Tortosa_1526_18980402|HeraldoDeZamora_18980728_00479|LaOpinion_Tarragona_XXIV_070_18980323|LaUnionRepublicana_Palma_18961010_0059|Revista_Rojo_y_Blanco_A_I{1,3}_N_[IVXLC]+|RevistaElHogar_\d{4}|RevistaFrayMocho_\d{3}|MundoGrafico_Madrid_\d{8}|plumaylapiz190[12]unse|blancoynegro(?:1922|2442|7147|8188|8709|9229)unse)\/page\/n\d+$/);
      expect(creditOf(p.source), p.answer).not.toBeNull();
    }
  });
});
