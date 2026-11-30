import { Router } from 'express';
import { listAffiliations } from '../controllers/affiliations.js';
import { listArcs } from '../controllers/arcs.js';
import { checkToken } from '../controllers/auth.js';
import { listCharacters, showCharacterPortrait, showCharacterSheet } from '../controllers/characters.js';
import { checkHealth } from '../controllers/health.js';
import { listNenCategories } from '../controllers/nenCategories.js';
import { requireToken } from '../middlewares/requireToken.js';
import { validateIds } from '../middlewares/validateIds.js';

export const routes = Router();

routes.get('/health', checkHealth);
routes.get('/auth', requireToken, checkToken);
routes.get('/arcs', listArcs);
routes.get('/nen-categories', listNenCategories);
routes.get('/affiliations', listAffiliations);
routes.get('/characters', validateIds('arcId', 'categoryId', 'affiliationId'), listCharacters);
routes.get('/characters/:characterId', validateIds('characterId'), showCharacterSheet);
routes.get('/characters/:characterId/portrait', validateIds('characterId'), showCharacterPortrait);
