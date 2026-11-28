// Tipus de la resposta de GET /api/game.
// Còpia manual de backend/src/content/schemas.ts: si canvia allà, canvia aquí.

export type ImpactIndicatorId = "descans" | "accessibilitat" | "economia";
export type IndicatorId = ImpactIndicatorId | "convivencia";

export interface Profile {
  id: string;
  nom: string;
  emoji: string;
  descripcio: string;
  necessitats: string[];
  molesties: string[];
  horaris: string;
  toDeVeu: string;
  pesos: Record<ImpactIndicatorId, number>;
}

export interface Indicator {
  id: IndicatorId;
  nom: string;
  emoji: string;
  descripcio: string;
  valorInicial: number;
  origen: "impactes" | "calculat";
}

export interface ScenarioOption {
  id: string;
  text: string;
}

export interface Scenario {
  id: string;
  titol: string;
  context: string;
  opcions: ScenarioOption[];
}

export interface GameContent {
  perfils: Profile[];
  indicadors: Indicator[];
  situacions: Scenario[];
}
