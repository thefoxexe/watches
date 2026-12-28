/** Les villes et les pays, là où le nom change d'une langue à l'autre : français~anglais~allemand~italien. */
export const L = ['fr', 'en', 'de', 'it'] as const;
export type Lang = (typeof L)[number];
const T = `Anvers~Antwerp~Antwerpen~Anversa
Augsbourg~Augsburg~Augsburg~Augusta
Bâle~Basel~Basel~Basilea
Berlin~Berlin~Berlin~Berlino
Berne~Bern~Bern~Berna
Bienne~Biel~Biel~Bienne
Bruxelles~Brussels~Brüssel~Bruxelles
Copenhague~Copenhagen~Kopenhagen~Copenaghen
Dresde~Dresden~Dresden~Dresda
Florence~Florence~Florenz~Firenze
Francfort~Frankfurt~Frankfurt~Francoforte
Genève~Geneva~Genf~Ginevra
Granges~Grenchen~Grenchen~Grenchen
Hambourg~Hamburg~Hamburg~Amburgo
La Havane~Havana~Havanna~L’Avana
Londres~London~London~Londra
Longeau~Lengnau~Lengnau~Lengnau
Lucerne~Lucerne~Luzern~Lucerna
Marseille~Marseille~Marseille~Marsiglia
Milan~Milan~Mailand~Milano
Moscou~Moscow~Moskau~Mosca
Munich~Munich~München~Monaco di Baviera
Naples~Naples~Neapel~Napoli
Neuchâtel~Neuchâtel~Neuenburg~Neuchâtel
Paris~Paris~Paris~Parigi
Pékin~Beijing~Peking~Pechino
Rome~Rome~Rom~Roma
Saint-Pétersbourg~Saint Petersburg~Sankt Petersburg~San Pietroburgo
Schaffhouse~Schaffhausen~Schaffhausen~Sciaffusa
Soleure~Solothurn~Solothurn~Soletta
Stuttgart~Stuttgart~Stuttgart~Stoccarda
Tchistopol~Chistopol~Tschistopol~Čistopol’
Thoune~Thun~Thun~Thun
Tokyo~Tokyo~Tokio~Tokyo
Venise~Venice~Venedig~Venezia
Vienne~Vienna~Wien~Vienna
Winterthour~Winterthur~Winterthur~Winterthur
Zurich~Zurich~Zürich~Zurigo`.split('\n').map((l) => l.split('~'));
export const town = (city: string, l: Lang) => T.find((t) => t[0] === city)?.[L.indexOf(l)] ?? city;
/** Pays : nom, puis « marques de montres … » dans chaque langue. */
export const LAND: Record<string, Record<Lang, [string, string]>> = Object.fromEntries(`ch~Suisse~Marques de montres suisses~Switzerland~Swiss watch brands~Schweiz~Schweizer Uhrenmarken~Svizzera~Marche di orologi svizzere
de~Allemagne~Marques de montres allemandes~Germany~German watch brands~Deutschland~Deutsche Uhrenmarken~Germania~Marche di orologi tedesche
fr~France~Marques de montres françaises~France~French watch brands~Frankreich~Französische Uhrenmarken~Francia~Marche di orologi francesi
jp~Japon~Marques de montres japonaises~Japan~Japanese watch brands~Japan~Japanische Uhrenmarken~Giappone~Marche di orologi giapponesi
us~États-Unis~Marques de montres américaines~United States~American watch brands~USA~Amerikanische Uhrenmarken~Stati Uniti~Marche di orologi americane
gb~Royaume-Uni~Marques de montres britanniques~United Kingdom~British watch brands~Grossbritannien~Britische Uhrenmarken~Regno Unito~Marche di orologi britanniche
it~Italie~Marques de montres italiennes~Italy~Italian watch brands~Italien~Italienische Uhrenmarken~Italia~Marche di orologi italiane
cn~Chine~Marques de montres chinoises~China~Chinese watch brands~China~Chinesische Uhrenmarken~Cina~Marche di orologi cinesi
ru~Russie~Marques de montres russes~Russia~Russian watch brands~Russland~Russische Uhrenmarken~Russia~Marche di orologi russe
au~Australie~~Australia~~Australien~~Australia~
at~Autriche~~Austria~~Österreich~~Austria~
by~Biélorussie~~Belarus~~Belarus~~Bielorussia~
is~Islande~~Iceland~~Island~~Islanda~
no~Norvège~~Norway~~Norwegen~~Norvegia~
nz~Nouvelle-Zélande~~New Zealand~~Neuseeland~~Nuova Zelanda~
pt~Portugal~~Portugal~~Portugal~~Portogallo~
se~Suède~~Sweden~~Schweden~~Svezia~
be~Belgique~~Belgium~~Belgien~~Belgio~
ca~Canada~~Canada~~Kanada~~Canada~
cz~République tchèque~~Czech Republic~~Tschechien~~Repubblica Ceca~
dk~Danemark~~Denmark~~Dänemark~~Danimarca~
es~Espagne~~Spain~~Spanien~~Spagna~
fi~Finlande~~Finland~~Finnland~~Finlandia~
in~Inde~~India~~Indien~~India~
kr~Corée du Sud~~South Korea~~Südkorea~~Corea del Sud~
my~Malaisie~~Malaysia~~Malaysia~~Malesia~
nl~Pays-Bas~~Netherlands~~Niederlande~~Paesi Bassi~
sg~Singapour~~Singapore~~Singapur~~Singapore~`.split('\n').map((l) => { const [k, ...x] = l.split('~'); return [k, Object.fromEntries(L.map((g, i) => [g, [x[i * 2], x[i * 2 + 1]]]))]; })) as never;
