import { Flashcard } from '../storage/flashcardStore';

/**
 * Implémentation de l'algorithme SM-2 (SuperMemo-2)
 * Grade:
 * 0: Oubli total / Incorrect
 * 1: Incorrect, mais la bonne réponse semblait familière
 * 2: Incorrect, mais la bonne réponse était facile à se rappeler
 * 3: Correct, mais avec beaucoup d'effort
 * 4: Correct, après une hésitation
 * 5: Correct, réponse parfaite
 * 
 * Dans notre app mobile, on simplifie souvent à 3 ou 4 boutons:
 * "Pas du tout" (0), "Difficile" (2), "Bien" (4), "Facile" (5)
 */

export function calculateNextReview(card: Flashcard, grade: number): Flashcard {
  let { ease, interval, repetitions } = card;

  if (grade >= 3) {
    // Correct
    if (repetitions === 0) {
      interval = 1;
    } else if (repetitions === 1) {
      interval = 6;
    } else {
      interval = Math.round(interval * ease);
    }
    repetitions += 1;
  } else {
    // Incorrect
    repetitions = 0;
    interval = 1;
  }

  // Calcul du nouvel Ease Factor (min 1.3)
  ease = ease + (0.1 - (5 - grade) * (0.08 + (5 - grade) * 0.02));
  if (ease < 1.3) ease = 1.3;

  // Calcul de la prochaine date (dueDate en timestamp)
  const now = Date.now();
  const oneDay = 24 * 60 * 60 * 1000;
  const dueDate = now + interval * oneDay;

  return {
    ...card,
    ease,
    interval,
    repetitions,
    dueDate,
  };
}

export const INITIAL_SM2_VALUES = {
  ease: 2.5,
  interval: 0,
  repetitions: 0,
};
