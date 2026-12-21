import { eventBus } from '../core/EventBus';
import type { GameState } from '../core/GameState';

export interface DialogueChoice {
  text: string;
  /** Nœud suivant ; absent = fin du dialogue. */
  next?: string;
  /** Condition d'affichage du choix. */
  if?: string;
}

export interface DialogueNode {
  /** Identifiant d'un personnage (voir characters.json) ou nom affiché tel quel. */
  speaker: string;
  text: string;
  next?: string;
  choices?: DialogueChoice[];
  /** Indicateurs de progression activés en affichant ce nœud. */
  setFlags?: string[];
}

export interface DialogueDefinition {
  start: string;
  nodes: Record<string, DialogueNode>;
}

/** Ce que l'interface doit afficher pour la ligne courante. */
export interface DialogueView {
  dialogueId: string;
  speaker: string;
  text: string;
  choices: string[];
}

/**
 * Exécute les dialogues décrits en JSON : enchaînement des nœuds, choix, conditions et indicateurs.
 * Ce format est prévu pour accueillir plus tard des quêtes et des dialogues scénarisés.
 */
export class DialogueSystem {
  private dialogueId: string | null = null;
  private node: DialogueNode | null = null;
  private visibleChoices: DialogueChoice[] = [];

  constructor(
    private readonly dialogues: Record<string, DialogueDefinition>,
    private readonly state: GameState,
    private readonly resolveSpeaker: (speaker: string) => string
  ) {}

  get isActive(): boolean {
    return this.dialogueId !== null;
  }

  has(id: string): boolean {
    return id in this.dialogues;
  }

  start(id: string): boolean {
    const definition = this.dialogues[id];
    if (!definition || this.isActive) {
      return false;
    }
    this.dialogueId = id;
    this.enter(definition.start);
    return true;
  }

  /** Passe à la suite. `choiceIndex` désigne la réponse choisie quand le nœud propose des choix. */
  advance(choiceIndex: number | null): void {
    if (!this.node || !this.dialogueId) {
      return;
    }
    if (this.visibleChoices.length > 0) {
      if (choiceIndex === null || choiceIndex < 0 || choiceIndex >= this.visibleChoices.length) {
        return;
      }
      this.enter(this.visibleChoices[choiceIndex].next);
      return;
    }
    this.enter(this.node.next);
  }

  private enter(nodeId: string | undefined): void {
    const id = this.dialogueId;
    if (!id) {
      return;
    }
    const node = nodeId ? this.dialogues[id].nodes[nodeId] : undefined;
    if (!node) {
      this.end();
      return;
    }
    this.node = node;
    node.setFlags?.forEach((flag) => this.state.setFlag(flag));
    this.visibleChoices = (node.choices ?? []).filter((choice) => this.state.check(choice.if));
    eventBus.emit('dialogue-show', {
      dialogueId: id,
      speaker: this.resolveSpeaker(node.speaker),
      text: node.text,
      choices: this.visibleChoices.map((choice) => choice.text)
    });
  }

  end(): void {
    const id = this.dialogueId;
    this.dialogueId = null;
    this.node = null;
    this.visibleChoices = [];
    if (id) {
      eventBus.emit('dialogue-ended', { dialogueId: id });
    }
  }
}
