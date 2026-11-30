import { Router } from 'express';
import { listAffiliations } from '../controllers/affiliations.js';
import { listArcs } from '../controllers/arcs.js';
import { checkToken } from '../controllers/auth.js';
import { createCharacter, listCharacters, showCharacterPortrait, showCharacterSheet } from '../controllers/characters.js';
import { checkHealth } from '../controllers/health.js';
import { listLocations } from '../controllers/locations.js';
import { listNenCategories } from '../controllers/nenCategories.js';
import { requireToken } from '../middlewares/requireToken.js';
import { uploadPortrait } from '../middlewares/uploadPortrait.js';
import { validateCreateCharacter } from '../middlewares/validateCreateCharacter.js';
import { validateIds } from '../middlewares/validateIds.js';

export const routes = Router();

routes.get('/health', checkHealth);
routes.get('/auth', requireToken, checkToken);
routes.get('/locations', listLocations);
routes.get('/arcs', listArcs);
routes.get('/nen-categories', listNenCategories);
routes.get('/affiliations', listAffiliations);
routes.get('/characters', validateIds('arcId', 'categoryId', 'affiliationId'), listCharacters);
routes.post('/characters', requireToken, uploadPortrait, validateCreateCharacter, createCharacter);
routes.get('/characters/:characterId', validateIds('characterId'), showCharacterSheet);
routes.get('/characters/:characterId/portrait', validateIds('characterId'), showCharacterPortrait);
