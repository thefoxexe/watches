import { A } from '../lib/app';
import { tr } from '../lib/i18n';
import { Icon } from '../ui';

export const MAIL = 'contact@10-10.watch';
export const Contact = () => <p className="row"><a className="btn line" href={`mailto:${MAIL}`}><Icon n="chat" />{MAIL}</a></p>;
/** Ce que le site garde, qui le voit et où c'est rangé. Chaque phrase décrit ce que le code et la base font vraiment : à relire quand ils changent. */
export const Privacy = () => <div className="wrap page narrow prose airy"><h1>{tr('Confidentialité')}</h1><p>{tr('Ce que 10-10 garde sur vous, qui peut le voir et comment l’effacer.')}</p>
  <h2>{tr('L’essentiel')}</h2><ul className="facts-list"><li>{tr('Vos données ne sont ni vendues ni louées. Il n’y a ni publicité ni traceur publicitaire.')}</li><li>{tr('Votre e-mail n’est jamais affiché.')}</li><li>{tr('Vous pouvez passer votre compte, ou seulement votre collection, en privé.')}</li><li>{tr('Vous pouvez tout effacer vous-même depuis les réglages.')}</li></ul>
  <h2>{tr('Compte public ou privé')}</h2><p>{tr('Au départ, un compte est public : tout le monde voit votre profil, vos publications, vos reposts et votre collection.')}</p>
  <p>{tr('En compte privé, les autres vous envoient une demande d’abonnement. Vos publications, vos reposts, vos photos du jour, votre collection et la liste de vos abonnés ne sont visibles que par les abonnés que vous acceptez. Ceux que vous aviez déjà le restent, et vous pouvez les retirer depuis votre profil.')}</p>
  <p>{tr('Restent visibles par tous : votre pseudo, votre nom, votre photo de profil, votre ville, votre biographie, votre numéro de membre, vos chiffres, et ce que vous écrivez dans les discussions ou sous la photo d’un compte public.')}</p>
  <p>{tr('Deux limites à connaître. Si quelqu’un qui a accès à une photo en transmet l’adresse directe, l’image peut s’ouvrir. Et une page déjà vue par un moteur de recherche peut mettre du temps à en disparaître.')}</p>
  <p>{tr('Vous pouvez aussi garder votre compte public et ne cacher que votre collection : personne d’autre ne la voit alors, même vos abonnés.')}</p><p className="row"><A className="btn line" href="/compte/reglages"><Icon n="lock" />{tr('Ouvrir mes réglages')}</A></p>
  <h2>{tr('Ce que nous gardons')}</h2><p>{tr('Votre e-mail et votre mot de passe, enregistré sous une forme illisible, pour vous connecter. Votre profil, vos photos, vos messages, votre collection, vos abonnements et vos j’aime, pour faire marcher le site. La date, l’adresse IP et le navigateur de vos connexions, pour la sécurité.')}</p>
  <p>{tr('La position GPS est retirée de vos photos avant l’envoi. Les photos « What are you wearing? » ne se voient que pendant 24 heures, puis sont effacées à votre visite suivante. Vos photos enregistrées et les membres masqués ne sont visibles que par vous. Dans les discussions, personne ne voit qui a voté.')}</p>
  <p>{tr('L’équipe relit les contenus signalés. Dans l’application, elle ne voit une publication privée que si quelqu’un l’a signalée.')}</p>
  <h2>{tr('Où c’est rangé')}</h2><p>{tr('La base de données et les photos sont hébergées à Zurich, en Suisse, par Supabase. Le site est diffusé par Vercel. Ces entreprises travaillent pour nous et peuvent aussi traiter des données techniques hors de Suisse.')}</p>
  <p>{tr('Si vous activez les notifications, l’adresse technique de votre appareil est gardée jusqu’à ce que vous les coupiez, et les messages passent par le service de votre navigateur : Apple, Google, Mozilla ou Microsoft.')} {tr('Quand quelqu’un touche « Traduire », ce texte public passe par un service de traduction automatique, sans le nom de son auteur.')} {tr('Nos mails partent par Resend, sans suivi d’ouverture : un message de bienvenue et, si besoin, un seul rappel pour votre numéro.')}</p>
  <p>{tr('Votre navigateur garde votre session, votre langue et quelques préférences d’affichage. Rien de cela ne sert à vous suivre ailleurs.')}</p>
  <h2>{tr('Vos droits')}</h2><p>{tr('Vous corrigez et effacez vos données depuis les réglages. Supprimer votre compte efface vos photos, vos messages et votre collection. Pour recevoir une copie de vos données ou poser une question, écrivez-nous.')}</p>
  <h2>{tr('Contact')}</h2><Contact /><p className="mut">{tr('Mise à jour : décembre 2026.')} <A href="/charte">{tr('Lire la charte')}</A></p></div>;
