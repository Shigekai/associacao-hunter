import {
  getAffiliations,
  getArcs,
  getLocations,
  getNenCategories,
} from '@/lib/api';
import { RegisterForm } from './RegisterForm';

export async function RegisterFormLoader() {
  const [locations, affiliations, arcs, nenCategories] = await Promise.all([
    getLocations(),
    getAffiliations(),
    getArcs(),
    getNenCategories(),
  ]);

  return (
    <RegisterForm lists={{ locations, affiliations, arcs, nenCategories }} />
  );
}
