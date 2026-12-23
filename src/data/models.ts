// Modèles et collections ajoutés sans prix : le site affiche « Valeur à renseigner », rien n'est inventé.
// Une ligne par genre : lettre: modèle, modèle… Options : « #référence » et « ~forme » (codes de WatchArt).
// P plongée · C chronographe · G GMT · S sport · H habillée · X complication · A aviation · N numérique
export const MODELS_RAW = `
= Rolex
P: Deepsea Challenge#126067, Submariner « Big Crown »#6538, Sea-Dweller « Double Red »#1665, Submariner Date#16800, Submariner Date « Bluesy »#116618LB, Submariner Date « Smurf »#116619LB
C: Cosmograph Daytona#6263, Cosmograph Daytona#6265, Cosmograph Daytona « Zenith »#16528, Chronographe « Jean-Claude Killy »#6036
G: GMT-Master « Root Beer »#16753, GMT-Master#6542, Explorer II « Freccione »#1655, Explorer II « Polar »#16550
S: Explorer#1016, Explorer#14270, Explorer#114270, Milgauss#1019, Milgauss#6541, Turn-O-Graph#116264, Datejust Oysterquartz#17000
H: Cellini Time#50505, Cellini Date#50519, Cellini Dual Time#50525, Prince#5441~t, King Midas~s, Day-Date Oysterquartz#19018
X: Cellini Moonphase#50535, Triple quantième « Stelline »#6062, Triple quantième « Padellone »#8171

= Patek Philippe
S: Nautilus#3800/1A~n, Nautilus#3900/1A~n, Nautilus#7118/1A~n, Nautilus « Jumbo »#5800/1A~n, Nautilus or rose#5711/1R~n, Nautilus Phases de lune or rose#5712R~n, Aquanaut#5065A~n, Aquanaut#5168G~n, Aquanaut « Advanced Research »#5650G~n, Aquanaut#5066A~n
H: Calatrava#3919, Calatrava#5227, Calatrava#5119, Calatrava#3520, Calatrava#5226G, Calatrava#6007G, Calatrava#3796, Gondolo#5111~t, Gondolo#5014~t, Officier#3960, Ellipse d'Or#3548, Ellipse d'Or#5738, Quartz Beta 21#3587~c, Asymétrique#3424
C: Chronographe#5170, Chronographe#5070, Chronographe#130, Chronographe#1463, Chronographe rattrapante#5370P, Chronographe monopoussoir#5975, Chronographe Quantième annuel#5905, Chronographe Quantième annuel#5960
X: Quantième perpétuel#3940, Quantième perpétuel#5327, Quantième perpétuel#5320G, Quantième perpétuel#5236P, Quantième perpétuel#2497, Quantième perpétuel#1526, Quantième perpétuel Chronographe#1518, Quantième perpétuel Chronographe#2499, Quantième perpétuel Chronographe#5204, Quantième annuel#5035, Quantième annuel#5146, Quantième annuel#5396, Quantième annuel régulateur#5235G, Sky Moon Tourbillon#5002, Sky Moon Tourbillon#6002G, Celestial#5102, Celestial#6102, Grandmaster Chime#6300, Répétition minutes#5078, Tourbillon Répétition minutes#5539
G: Heure universelle#5110, Heure universelle#5130, Heure universelle#2523, Alarme Travel Time#5520P

= Audemars Piguet
S: Royal Oak#14790ST~o, Royal Oak#15300ST~o, Royal Oak « Mini »#67630BA~o, Royal Oak or jaune#15202BA~o, Royal Oak Concept~o, [RE]Master01, [RE]Master02~s
C: Royal Oak Chronographe#25860ST~o, Royal Oak Chronographe#26320ST~o, Royal Oak Offshore Chronographe#26170ST~o, Royal Oak Offshore Chronographe 43#26420~o, Code 11.59 Chronographe#26393BC, Huitième
P: Royal Oak Offshore Diver#15703ST~o, Royal Oak Offshore Diver#15710ST~o
X: Royal Oak Quantième perpétuel#25654ST~o, Royal Oak Quantième perpétuel#25820ST~o, Royal Oak Tourbillon#26510ST~o, Star Wheel, Jules Audemars Quantième perpétuel, Jules Audemars Équation du temps, Code 11.59 Starwheel#15212NB, Millenary
H: Edward Piguet~t, Jules Audemars#15180, Cobra~t

= Vacheron Constantin
S: Overseas#42042, Overseas#47040, Phidias, 333~o
C: Overseas Chronographe#49150, Traditionnelle Chronographe, Harmony Chronographe~c, Historiques Cornes de vache 1955#5000H, Les Historiques Chronographe#47101
H: Patrimony Date, Patrimony Extra-plate#33155, Traditionnelle Petite seconde#82172, Malte Tonneau~b, Historiques 1968~s, Chronomètre Royal, Égérie
X: Patrimony Quantième perpétuel#43175, Patrimony Jour-date rétrogrades#86020, Overseas Tourbillon#6000V, Mercator, Malte Tourbillon~b, Saltarello#43041~c, Traditionnelle Heures du monde#86060

= A. Lange & Söhne
H: Saxonia, Saxonia Automatik, Langematik, Cabaret~t, 1815 Up/Down, Richard Lange, Arkade~t, Lange 1 Petite
X: Lange 1 Moon Phase, Lange 1 Quantième perpétuel, Lange 1 Tourbillon, Grande Lange 1, Saxonia Annual Calendar, Langematik Perpetual, Richard Lange Pour le Mérite, Richard Lange Jumping Seconds, Terraluna, Zeitwerk Striking Time, Zeitwerk Date, Tourbograph Pour le Mérite, 1815 Tourbillon, Cabaret Tourbillon~t
C: Double Split, Triple Split, Datograph Perpetual, 1815 Rattrapante
G: Lange 1 Time Zone

= Omega
C: Speedmaster « Broad Arrow »#CK2915, Speedmaster#145.012, Speedmaster Reduced#3510.50, Speedmaster Racing, Speedmaster '57, Speedmaster Super Racing, Speedmaster Chronoscope, Speedmaster Mark II#145.014~b, Speedmaster 125#378.0801, Speedmaster X-33 Skywalker, Speedmaster Calibre 321, Speedmaster 38, Speedmaster Moonphase, Bullhead#146.011, Flightmaster#145.036, Chrono-Quartz~t, Seamaster 321, Seamaster Diver 300M Chronographe, Dynamic Chrono
P: Seamaster 300#165.024, Seamaster 300#CK2913, Seamaster PloProf 600#166.077, Seamaster PloProf 1200M, Seamaster 120, Seamaster 200 « SHOM », Planet Ocean Ultra Deep, Planet Ocean Chronographe, Seamaster 300M « GoldenEye »#2541.80, Seamaster 1948
S: Railmaster#CK2914, Railmaster, Aqua Terra Worldtimer, Aqua Terra Shades, Aqua Terra Small Seconds, Dynamic, Genève
H: Constellation Manhattan, Constellation Globemaster, Constellation « C-Shape »~c, De Ville Prestige, De Ville Hour Vision, De Ville Ladymatic, De Ville Tourbillon central, De Ville X2~s, Seamaster De Ville, Seamaster Cosmic
G: Seamaster Diver 300M GMT « Great White », Aqua Terra GMT, Planet Ocean GMT

= Cartier
H: Tank Solo~t, Tank Anglaise~t, Tank MC~s, Tank Basculante~t, Tank Divan~t, Tank à vis~t, Tank Asymétrique~t, Tank Chinoise~s, Tank Folle~t, Must de Cartier~t, Baignoire, Baignoire Allongée, Tortue~b, Cloche~b, Tonneau~b, Ronde de Cartier, Ronde Solo, Ronde Must, Drive de Cartier~c, Clé de Cartier, Pebble, Ceinture~s, Gondole~s, Trinity, Coussin~c, Vendôme, Hypnose, Panthère Ruban~s
S: Santos 100~s, Santos Galbée~s, Santos Octagon~o, Roadster~b, Pasha C, Pasha Seatimer, Santos Ronde, Cougar, Colisée
C: Pasha Chronographe, Santos 100 Chronographe~s, Roadster Chronographe~b, Tortue Monopoussoir~b, Tank Française Chronoflex~s, Cartier 21 Chronoscaph
P: Calibre de Cartier Diver
X: Calibre de Cartier, Rotonde de Cartier Tourbillon mystérieux, Santos-Dumont Squelette~s, Santos-Dumont Rewind~s, Ballon Bleu Tourbillon volant

= Jaeger-LeCoultre
H: Reverso Classic Medium~v, Reverso One~v, Reverso Squadra~s, Reverso Grande Taille~v, Reverso Grande Date~v, Master Ultra Thin Date, Master Control, Rendez-Vous, Étrier~t, Dress watch 1950, Odysseus
X: Reverso Tribute Quantième~v, Reverso Hybris Mechanica~v, Reverso Tribute Nonantième~v, Master Ultra Thin Perpetual, Master Control Calendar, Master Eight Days Perpetual, Duomètre, Gyrotourbillon, Atmos (pendule)~s, Futurematic#E502, Memovox
C: Master Control Chronograph Calendar, Polaris Chronographe, Master Compressor Chronographe, Reverso Tribute Chronographe~v, Deep Sea Chronographe
G: Master Geographic, Master Hometime, Polaris Geographic
P: Polaris Mariner Memovox, Master Compressor Diving, Deep Sea Alarm

= IWC
A: Grande Montre d'Aviateur 46#IW500401, Grande Montre d'Aviateur « Le Petit Prince », Mark XI, Mark XII#IW3241, Mark XV#IW3253, Mark XVI#IW3255, Mark XVII#IW3265, Spitfire Automatic, Pilot's Watch Automatic 36, Pilot's Watch Timezoner
C: Pilot's Chronograph 41, Pilot's Chronograph 43, Doppelchronograph#IW3711, Fliegerchronograph#IW3706, GST Chronograph#IW3707, Porsche Design Titan Chronograph, Da Vinci Chronographe, Portofino Chronographe, Portugieser Yacht Club, Ingenieur Chronographe
P: Aquatimer Automatic, Aquatimer Automatic 2000, Aquatimer Chronographe, Aquatimer Deep Two, Ocean 2000 Porsche Design
H: Portofino Hand-Wound Eight Days, Portofino Midsize, Portugieser Hand-Wound Eight Days, Portugieser Automatic 40, Portugieser#325, Calibre 89, Da Vinci Automatic~b, Yacht Club Automatic~c
X: Da Vinci Quantième perpétuel#IW3750, Portugieser Eternal Calendar, Portugieser Annual Calendar, Portugieser Tourbillon Mystère, Pallweber, Portugieser Sidérale Scafusia
S: Ingenieur#IW3239, Ingenieur Automatic 35, Ingenieur « Jumbo »#IW3227, Ingenieur#666

= Panerai
P: Submersible QuarantaQuattro~c, Submersible Carbotech~c, Submersible BMG-Tech~c, Submersible Chrono Flyback~c, Submersible « Pangaea »~c
S: Luminor Marina#PAM00111~c, Luminor Base#PAM00112~c, Luminor Due~c, Luminor Marina Carbotech~c, Luminor 1950 3 Days~c, Luminor 1950 « Fiddy »#PAM00127~c, Luminor Marina Quaranta~c, Luminor Logo~c, Radiomir 1940~c, Radiomir Black Seal~c, Radiomir California~c, Radiomir Quaranta~c, Luminor « Bronzo »#PAM00382~c, Mare Nostrum
G: Luminor GMT~c, Luminor 1950 8 Days GMT~c, Radiomir 8 Days GMT~c
C: Luminor Chrono~c, Luminor Daylight~c, Radiomir Chronographe~c
X: Luminor Equation of Time~c, Lo Scienziato~c, Radiomir Annual Calendar~c, Luminor Perpetual Calendar~c

= Tudor
P: Black Bay Pro#79470, Black Bay Bronze#79250BA, Black Bay Ceramic#79210CNU, Black Bay 58 18K#79018V, Black Bay 58 925#79010SG, Black Bay 58 GMT#7939G1A0NRU, Black Bay 68, Pelagos FXD#25707B, Pelagos LHD#25610TNL, Pelagos Ultra, Submariner#7928, Submariner#79090, Submariner#76100, Hydronaut
C: Black Bay Chrono « Panda »#79360N-0002, Heritage Chrono#70330N, Heritage Chrono « Blue »#70330B, Oysterdate « Montecarlo »#7149, Oysterdate « Home Plate »#7031, Oysterdate « Big Block »#79160, Prince Chronographe « Tiger »#79280, Pelagos FXD Chrono, Fastrider
S: Black Bay 32#79580, Black Bay 36#79500, Black Bay 41#79540, Black Bay 31, North Flag#91210N, Heritage Ranger#79910, Royal#28600, 1926, Glamour Date, Clair de Rose, Style, Prince Oysterdate#76200, Oyster Prince#7809
G: Heritage Advisor#79620TN

= TAG Heuer
C: Autavia#2446, Autavia#1163, Autavia Calibre Heuer 02, Carrera Calibre 16, Carrera Calibre 1887, Carrera Heuer 01, Carrera Heuer 02, Carrera Sport Chronograph, Carrera Skipper, Carrera Plasma, Grand Carrera, Monaco Gulf~s, Monaco Calibre 12~s, Monaco V4~s, Monaco Split-Seconds~s, Monaco Calibre 36~s, Silverstone~c, Montreal~c, Camaro~c, Monza~c, Link Chronographe, Formula 1 Chronographe, 2000 Chronographe, Bundeswehr#1550SG, Calculator, SLR, Indy 500, Kirium Chronographe
P: Aquaracer Professional 200, Aquaracer Solargraph, Aquaracer Calibre 5, 2000 Professional, 1000 Professional, Super Professional
S: Carrera Date, Formula 1, Formula 1 (1986), Formula 1 Solargraph, Link, S/EL, 6000, Kirium, Connected
G: Carrera Twin-Time, Aquaracer GMT, Formula 1 GMT

= Breitling
C: Navitimer 1461, Navitimer Cosmonaute, Navitimer World, Navitimer Automatic 41, Montbrillant, Chronomat B01, Chronomat Evolution, Chronomat 44, Chronomat#81950, Chronomat 32, Super Chronomat, Top Time, Top Time Deus, Avenger B01, Super Avenger, Transocean Chronograph, Premier B09, Premier Duograph B15, Bentley Motors, Bentley GT, Superocean Heritage Chronographe, Duograph, Chrono-Matic, AVI 765 « Co-Pilot », Endurance Pro, Crosswind, Blackbird, Bullhead 1970~c
P: Superocean Automatic 42, Superocean Automatic 44, Superocean Steelfish, Superocean II 36, Superocean Slow Motion, Avenger II Seawolf, Colt, Superocean Heritage '57
A: Emergency, Aerospace, Avenger Automatic 42, Exospace B55, Cockpit
S: Navitimer 35, Navitimer 32, Galactic, Callistino, Chronomat 36, Chronomat GMT 40
G: Avenger GMT, Avenger II GMT, Navitimer GMT, Transocean Unitime

= Zenith
C: El Primero#A384, El Primero#A385, El Primero Chronomaster Open, El Primero 36'000 VpH, El Primero Rainbow, El Primero De Luca, El Primero Captain, El Primero Stratos Flyback, Chronomaster Revival, Defy El Primero 21, Defy Chroma, Pilot Big Date Flyback, Cairelli CP-2, TV~s
A: Pilot Type 20, Pilot Automatic
P: Defy Revival A3648~o, Rainbow Elite, Defy Revival Diver
S: Defy Classic, Defy Midnight, Defy Lab, Defy Skyline Skeleton~o, Defy Revival A3642~o
H: Elite Classic, Elite Moonphase, Stellina, Captain, Port Royal~t, Calibre 135
X: Academy Christophe Colomb, El Primero Triple quantième, Futur Time Command

= Richard Mille
S: RM 005~b, RM 010~b, RM 016~t, RM 029~b, RM 030~b, RM 033, RM 037~b, RM 07-01~b, RM 016 Extra-plate~t, RM 72-01~b, RM 74-01~b, RM 65-01~b, RM 60-01~b, RM 63-01~b, RM 35-03~b, RM 88~b
X: RM 002~b, RM 012~b, RM 017~t, RM 025, RM 027~b, RM 038~b, RM 50-03~b, RM 51-02~b, RM 52-01 « Skull »~b, RM 56-02 Sapphire~b, RM 70-01 Alain Prost~b, RM 69 Erotic~b, RM UP-01 Ferrari~t
C: RM 004~b, RM 008~b, RM 72-01 Lifestyle Chronographe~b, RM 40-01 McLaren~b, RM 50-04 Kimi Räikkönen~b
P: RM 028~r, RM 032~r

= Hublot
S: Classic#1910, Classic Fusion Titanium, Classic Fusion 38, Big Bang One Click, Big Bang Sang Bleu, Spirit of Big Bang~b, Square Bang Unico~s, King Power, Big Bang Integrated Time Only
C: Big Bang Sapphire, Big Bang All Black, Big Bang Ferrari, Classic Fusion Aerofusion, Elegant Chronograph, Big Bang Aero Bang, Senna Édition limitée, Big Bang Meca-10
P: Plongeur Professional, King Power Oceanographic 4000, Big Bang King
G: Classic GMT, Big Bang Unico GMT
X: MP-05 LaFerrari~t, MP-10, MP-11, MP-02 Key of Time, Classic Fusion Tourbillon, Big Bang Tourbillon

= F.P. Journe
X: Tourbillon Souverain, Tourbillon Souverain Vertical, Répétition Souveraine, Sonnerie Souveraine, Octa Quantième perpétuel, Octa Réserve de marche, Chronomètre Optimum, Vagabondage I~c, Vagabondage II~c, Vagabondage III~c, FFC, Astronomic Souveraine
C: Centigraphe Souverain, Chronographe Monopoussoir Rattrapante, LineSport Chronographe
S: LineSport Automatique, Élégante 40
H: Octa Divine, Quantième annuel Octa

= Breguet
A: Type XX Aéronavale#3800, Type XX Transatlantique#3820, Type XXI#3810, Type XXII#3880, Type 20#2057
H: Classique#5177, Classique#7147, Classique#5140, Classique#3130, Reine de Naples#8918, Reine de Naples#8908, Héritage~b, Tradition Dame#7038
X: Classique Tourbillon#5367, Classique Tourbillon Squelette#3355, Classique Quantième complet#3040, Classique Phases de lune#7787, Classique Tourbillon Quantième perpétuel#3757, Tradition Tourbillon#7047, Tradition Chronographe#7077, Classique Hora Mundi#5717, Marine Équation marchante#5887, Classique Chronométrie#7727, Double Tourbillon#5347
S: Marine#5817, Marine Dame#9517, Marine#3460
C: Marine Chronographe#5527, Marine Chronographe#5827, Classique Chronographe#5287

= Blancpain
P: Fifty Fathoms 1953, Fifty Fathoms MIL-SPEC, Fifty Fathoms Tech, Fifty Fathoms 70th Anniversary, Bathyscaphe Chronographe Flyback, X Fathoms, 500 Fathoms, Fifty Fathoms Tourbillon, Bathyscaphe Quantième complet, Scuba Fifty Fathoms Ocean of Storms
H: Villeret Ultraplate, Ladybird, Villeret Automatique, Villeret Grande Date, Villeret Demi-savonnette, Villeret Quantième phases de lune Dame
X: Villeret Quantième perpétuel, Villeret Tourbillon, Villeret Carrousel Phases de lune, 1735 Grande Complication, Villeret Calendrier chinois, L-evolution~c, Léman Réveil GMT
C: Léman Chronographe Flyback, Air Command, Villeret Chronographe
S: Léman Automatique, Trilogy

= Chopard
C: Mille Miglia GTS Chrono, Mille Miglia Chronographe, Alpine Eagle XL Chrono, Grand Prix de Monaco Historique, Superfast
H: L.U.C 1.96, L.U.C Quattro, L.U.C Full Strike, L.U.C 1860, Happy Sport, Happy Diamonds, Imperiale, La Strada~t, L'Heure du Diamant, Classic Racing
X: L.U.C Lunar One, L.U.C Lunar Big Date, L.U.C Perpetual Twin, L.U.C Flying T Twin, L.U.C Tourbillon, L.U.C Perpetual T
G: L.U.C GMT One, L.U.C Time Traveler One, Mille Miglia GMT
S: Alpine Eagle 36, Alpine Eagle 33, Alpine Eagle Cadence 8HF, St. Moritz, Gstaad, Mille Miglia GTS Power Control

= Piaget
S: Polo S, Polo Skeleton, Polo Field, Polo FortyFive, Polo (1979)~s
H: Altiplano 38, Altiplano 40, Altiplano Ultimate Automatic, Altiplano Ultimate Concept, Altiplano~s, Limelight Gala, Possession, Emperador Coussin~c, Black Tie Vintage Inspiration, Andy Warhol~c, Classe 90, Dancer, Protocole~t, Limelight Magic Hour, Swinging Sautoir
C: Polo Chronographe, Altiplano Chronographe, Gouverneur Chronographe
X: Altiplano Tourbillon, Polo Perpetual Calendar, Emperador Tourbillon~c

= Girard-Perregaux
S: Laureato (1975)~o, Laureato Evo3~o, Laureato Absolute~o, Laureato Skeleton~o, Laureato Fifty~o
H: 1966, Vintage 1945~t, Cat's Eye, 1966 Orion, Free Bridge
C: Laureato Chronographe~o, Laureato Green Ceramic Aston Martin~o, Ferrari 250 GT, R&D 01, Sea Hawk Chronographe
P: Sea Hawk, Sea Hawk II Pro, Deep Diver
X: Tourbillon sous trois ponts d'or, Neo Bridges, Constant Escapement L.M., Tri-Axial Tourbillon, 1966 Quantième annuel, WW.TC
N: Casquette 2.0~q

= H. Moser & Cie
S: Streamliner Small Seconds~c, Pioneer Tourbillon, Pioneer Retrograde Seconds
H: Endeavour Centre Seconds, Endeavour Small Seconds, Venturer Small Seconds, Heritage Bronze, Swiss Alp Watch~t
X: Endeavour Perpetual Calendar, Endeavour Perpetual Moon, Endeavour Tourbillon, Streamliner Perpetual Calendar~c, Streamliner Tourbillon~c, Henry Double Hairspring~t
C: Streamliner Flyback Chronograph~c, Endeavour Chronograph Pusher
G: Endeavour Dual Time

= Grand Seiko
H: First (1960), 44GS (1967), 62GS, Snowflake (ancien logo)#SBGA011, Kira-zuri, SBGW001#SBGW001, SBGW005#SBGW005, SBGW231#SBGW231, SBGW301#SBGW301, SBGR051#SBGR051, SBGR037#SBGR037, SBGR053#SBGR053, Shunbun Hi-Beat, White Birch Spring Drive#SLGA009, Birch Bark#SLGW003, Mount Iwate#SBGH267
S: Hi-Beat 36000#SBGH201, Skyflake#SBGA407, Quartz 9F#SBGV245, Quartz 9F#SBGN003, Evolution 9 Tokyo Lion
P: Diver 200M Spring Drive#SBGA229, Diver 600M Hi-Beat#SBGH255, Lake Suwa Diver#SLGA015
G: GMT Spring Drive#SBGE201, GMT Spring Drive#SBGE255, GMT Hi-Beat#SBGJ201, GMT Quartz#SBGN027, GMT « Shosho »#SBGE283
C: Chronographe Spring Drive GMT#SBGC201, Chronographe Tentagraph#SLGC001
X: Kodo Constant-Force Tourbillon#SLGT003, Spring Drive 8 Days, Répétition minutes Spring Drive

= Tissot
S: PRX Quartz 40, PRX Quartz 35, PRX Powermatic 80 35, PRX Digital~q, PR 50, PR 100, PR 516, Gentleman Powermatic 80, T-Race, T-Touch, T-Touch Connect Solar, T-Sport PRC 200, Supersport
C: PRX Automatic Chronograph, PR 516 Chronograph, Seastar 1000 Chronograph, PRC 200 Chronograph, Telemeter 1938, Navigator, Chrono XL, T-Race MotoGP
P: Seastar 1000 Powermatic 80, Seastar 2000 Professional, Sideral
H: Visodate, Heritage 1938, Tradition, Ballade Powermatic 80, Chemin des Tourelles, Couturier, Everytime, Lovely, Bellissima, Banana~t, Carson, Stylist, RockWatch, WoodWatch, Bridgeport, T-One, Bella Ora

= Longines
P: HydroConquest 39, HydroConquest GMT, Legend Diver 39, Legend Diver Bronze, Ultra-Chron, Skin Diver, Heritage Diver 1967
C: Conquest Chronographe, Spirit Flyback, Record Chronographe, Avigation BigEye, Heritage 1973, 13ZN, 30CH, Column-Wheel Monopusher, Master Chronographe, Lindbergh Chronographe, HydroConquest Chronographe
A: Spirit 40, Spirit 37, Spirit Pilot, Weems Second-Setting, Lindbergh Hour Angle, Military « Majetek »~c
H: Conquest Heritage, Conquest Heritage Central Power Reserve, Flagship, Flagship Heritage, Record, La Grande Classique, DolceVita~t, Mini DolceVita~t, PrimaLuna, Présence, Heritage Classic, Master Collection, Silver Arrow, Symphonette, Evidenza~b
S: Conquest, Conquest V.H.P., Admiral, Ultronic
X: Master Retrograde, Master Collection Annual Calendar, Conquest Classic Phases de lune, Master Quantième complet
G: Master Collection GMT, Spirit Zulu Time 42

= Swatch
C: MoonSwatch Mission to Mars, MoonSwatch Mission to Mercury, MoonSwatch Mission to Venus, MoonSwatch Mission to Earth, MoonSwatch Mission to Jupiter, MoonSwatch Mission to Saturn, MoonSwatch Mission to Uranus, MoonSwatch Mission to Neptune, MoonSwatch Mission to Pluto, MoonSwatch Mission to the Sun, MoonSwatch Moonshine Gold, MoonSwatch Moonphase Snoopy, MoonSwatch Earthphase, Chrono Plastic, Irony Chrono
P: Blancpain x Swatch Arctic Ocean, Blancpain x Swatch Pacific Ocean, Blancpain x Swatch Atlantic Ocean, Blancpain x Swatch Indian Ocean, Blancpain x Swatch Antarctic Ocean, Blancpain x Swatch Ocean of Storms, Scuba 200
S: Sistem51, Irony, Skin, Gent Original, New Gent, Big Bold, Once Again#GB743, What If?~s, Pop Swatch, Jelly Fish, Flik Flak, Mazzolari
N: The Beep, Swatch Touch, .beat

= Ulysse Nardin
P: Diver X, Diver Titanium, Lady Diver, Diver Hammerhead Shark, Marine Diver
S: Marine Torpilleur, Marine Chronometer Manufacture, Marine 1846, Blast Hourstriker, Blast Skeleton X
X: Freak, Freak Vision, Freak ONE, Freak S, Astrolabium Galileo Galilei, Planetarium Copernicus, Tellurium Johannes Kepler, Blast Tourbillon, Sonata, Moonstruck, Perpetual Ludovico, Genghis Khan
H: Classico, Jade, San Marco
C: Marine Chronograph, Maxi Marine Chronograph, Diver Chronograph
G: GMT ± Perpetual, Dual Time

= Bulgari
H: Serpenti Seduttori, Serpenti Spiga, Lvcea, Divas' Dream, Assioma~s, Rettangolo~t, BVLGARI BVLGARI, Allegra
S: Octo Roma, Octo Solotempo~o, Octo Finissimo S~o, Aluminium, Diagono, Ergon~b
C: Octo Finissimo Chronographe GMT~o, Aluminium Chronographe, Diagono Chronographe, Octo Roma Chronographe, Octo Velocissimo~o
X: Octo Finissimo Tourbillon~o, Octo Finissimo Quantième perpétuel~o, Octo Finissimo Répétition minutes~o, Octo Finissimo Ultra~o, Octo Roma Papillon Tourbillon
P: Diagono Scuba

= Hermès
H: Arceau, Cape Cod~s, Heure H~s, Médor~s, Kelly~s, Slim d'Hermès, Faubourg, Nantucket~t, Galop d'Hermès, Dressage~b, Carré H~s, Arceau Squelette
C: Arceau Chrono Titane, H08 Chronographe Monopoussoir~c, Clipper Chronographe
S: Clipper, Hermès Cut
X: Arceau Le temps suspendu, Slim d'Hermès Quantième perpétuel, Arceau Le temps voyageur, Slim d'Hermès GMT

= Seiko
P: SKX007#SKX007, SKX009#SKX009, SKX013#SKX013, 62MAS#6217-8001, « Turtle »#6309-7040~c, « Willard »#6105-8110~c, Prospex Turtle#SRP777~c, Prospex Samurai#SRPB51, Prospex Sumo#SBDC031, Prospex Monster#SRP307, Orange Monster#SKX781, Marinemaster 300#SBDX001, Tuna 300#SBBN007, Prospex 62MAS Reissue#SPB143, Prospex Captain Willard#SPB151~c, Prospex Shogun, Prospex « King Turtle »#SRPE03~c, Arnie#SNJ025, Prospex Speedtimer Solar Diver
S: 5 Sports#SRPD55, 5 Sports#SNK809, 5 Sports Field#SRPG27, 5 Sports#SNXS79, SARB033#SARB033, SARB035#SARB035, Alpinist#SARB017, Prospex Alpinist#SPB121, King Seiko#SPB279, King Seiko#44-9990, King Quartz, Lord Marvel, Lord Matic, Bell-Matic, Kinetic, Sportura Kinetic, Astron GPS Solar, Quartz Astron 35SQ~c, 5 Actus
C: Speed-Timer « Pogue »#6139-6005~c, « Bullhead »#6138-0040~c, « Panda »#6138-8020~c, Prospex Speedtimer Solar#SSC813, Prospex Speedtimer Automatic#SRQ035, Chronographe#SNA451, Giugiaro « Ripley »#7A28-7000, Premier Kinetic Perpetual
H: Presage Cocktail Time#SRPB41, Presage Cocktail Time#SRPB43, Presage Enamel#SPB161, Presage Style 60's, Presage Sharp Edged, Lukia, Skyliner, Champion, Sportsmatic
G: 5 Sports GMT#SSK001, 5 Sports GMT#SSK003, Prospex GMT#SPB381, Presage Sharp Edged GMT
N: Digital G757 « Octopussy »#G757-5020, Data-2000, A159, LC 0674

= Citizen
P: Promaster Diver#NY0040, Promaster Diver Eco-Drive#BN0150, Promaster Aqualand#JP2000, Promaster « Fugu »#NY0070, Promaster Orca#BN0230
S: Tsuyosa#NJ0150, Eco-Drive One, Super Titanium, Garrison, Series 8 831, Series 8 870, Eco-Drive 365~c
C: « Bullhead »#67-9011, Promaster Skyhawk A-T, Brycen, Tsuki-yomi A-T
H: The Citizen Chronometer, The Citizen Caliber 0100, Attesa, Exceed, Crystron, Chronomaster
G: Series 8 GMT, Satellite Wave GPS
N: Ana-Digi Temp#JG2101

= Casio
N: G-Shock#DW-5600, G-Shock#DW-5000C, G-Shock#GMW-B5000, G-Shock#DW-6900, G-Shock Frogman#DW-8200, G-Shock Mudmaster, G-Shock Rangeman#GW-9400, F-91W#F-91W, A158W#A158W, A168W#A168W, A1000#A1000, Royale#AE-1200, Data Bank#CA-53W, Vintage A700#A700W, Pro Trek, Baby-G#BG-169
S: G-Shock « CasiOak »#GA-2100~o, G-Shock Full Metal « CasiOak »#GM-B2100~o, G-Shock MR-G, G-Shock MT-G, G-Shock#GA-100, Edifice, Oceanus#OCW-S100, Oceanus Manta, Lineage
P: Duro#MDV-106

= Orient
P: Mako#FEM65001, Mako II#FAA02001, Ray II#FAA02004, Kamasu#RA-AA0001, Triton
H: Bambino#FAC00004, Bambino Version 2, Bambino 38, Sun & Moon
S: Defender, Tristar, Neo Seventies

= Orient Star
H: Classic, Heritage Gothic, Layered Skeleton, M34 F8 Skeleton, Elegant Classic
S: Outdoor, Avant-Garde Skeleton, M34 F7
P: Diver 1964, Sports Diver
X: M45 Mechanical Moon Phase

= Credor
S: Locomotive, Linealx
H: Eichi, Eichi II, Signo, Goldfeather
X: Minute Repeater, Fugaku Tourbillon

= Hamilton
S: Khaki Field Mechanical#H69439931, Khaki Field Automatic, Khaki Field Murph#H70605731, Khaki Field Murph 38, Khaki Field Officer, Khaki Field Expedition, Ventura, Ventura Automatic, Ventura Elvis80, Pulsomatic
A: Khaki Aviation Pilot, Khaki Aviation X-Wind, Khaki Aviation Converter, Khaki Pilot Pioneer~c
P: Khaki Navy Scuba, Khaki Navy Frogman, Khaki Navy BeLOWZERO
C: Intra-Matic Chronograph H, Chrono-Matic 50, Jazzmaster Chronograph, Khaki Field Auto Chrono, Pan Europ
H: Jazzmaster Open Heart, Jazzmaster Thinline, Jazzmaster Performer, American Classic Boulton~t, American Classic Intra-Matic, American Classic Spirit of Liberty, Ardmore~t, Piping Rock
N: Pulsar P2, PSR Digital

= Oris
P: Aquis Date, Aquis Date Calibre 400, Aquis Upcycle, Aquis Depth Gauge, Divers Sixty-Five, Divers Sixty-Five Bronze « Carl Brashear », AquisPro 4000m, Divers Date
A: Big Crown Pointer Date, Big Crown ProPilot, ProPilot X Calibre 400, ProPilot X Kermit, ProPilot Altimeter, Big Crown Propilot Big Date
S: Hölstein Edition, Rectangular~t, TT1
H: Artelier, Classic Date, Roberto Clemente
C: Divers Sixty-Five Chronograph, Chronoris Date, Williams Chronograph, Aquis Chronograph
X: Big Crown ProPilot Worldtimer, Artelier Complication

= Nomos Glashütte
H: Tangente, Tangente 38, Tangente neomatik 41 Update#180, Tangente Sport, Orion, Orion 38, Orion neomatik, Ludwig, Ludwig neomatik 41, Tetra~s, Metro, Metro Date Power Reserve, Minimatik, Autobahn, Lambda, Lux~b
S: Club, Club Campus, Club Campus 38, Club Sport neomatik 42, Ahoi, Ahoi neomatik
G: Zürich Worldtimer, Tangomat GMT, Club Sport neomatik Worldtimer

= Glashütte Original
H: Senator Excellence, Senator Observer, Senator Automatic, Sixties, PanoMaticLunar, PanoReserve, PanoMaticInverse, Lady Serenade
S: Seventies Panorama Date~s, SeaQ 1969, Spezichron
P: SeaQ, SeaQ Panorama Date, Sport Evolution
C: Seventies Chronograph Panorama Date~s, Sixties Chronograph, PanoGraph, Senator Chronograph
X: Senator Chronometer, Senator Cosmopolite, Senator Perpetual Calendar, PanoLunarTourbillon

= Sinn
C: 103, 104, 356 Flieger, 358, 140, 144, 903, EZM 1, EZM 10, 155 Bundeswehr, 910 Anniversary
A: 556, 556 A, 556 I, 656, 657, 857 UTC, 104 St Sa
P: U1, U2, U50, T50, U212, EZM 3, T1
H: 1736, 1746, 6000 Frankfurt, 6200 Meisterbund
G: 105 St Sa UTC, 856 UTC

= Bell & Ross
A: BR 01-92~s, BR 03-92~s, BR 03 Heritage~s, BR 03 Horizon~s, BR 01 Radar~s, BR V1-92, BR V2-92, Vintage 123, Type 123
P: BR 03-92 Diver~s, BR 02
C: BR 03-94 Chronographe~s, BR V3-94, BR 126, Space 1
S: BR 05~c, BR 05 Skeleton~c, BR 05 Artline~c, BR S~s, BR-X5~c
G: BR 05 GMT~c, BR 03-93 GMT~s
X: BR 01 Skull~s, BR-X1 Tourbillon~s

= Baume & Mercier
S: Riviera, Riviera Tideograph, Clifton Club
H: Classima, Clifton Baumatic, Hampton~t, Linea, Promesse
C: Capeland, Clifton Chronographe, Riviera Chronographe
X: Clifton Baumatic Perpetual Calendar, Clifton Moon-Phase

= Montblanc
C: 1858 Monopusher, TimeWalker Chronograph, Star Legacy Nicolas Rieussec, 1858 Split Second, Heritage Pulsograph
P: 1858 Iced Sea, 1858 Iced Sea 0 Oxygen
S: 1858 Automatic, 1858 Geosphere, Boheme, Summit
H: Star Legacy Moonphase, Tradition Date, Star Classique
G: 1858 GMT
X: Heritage Spirit Perpetual Calendar, Metamorphosis, ExoTourbillon

= Rado
S: Captain Cook, Captain Cook High-Tech Ceramic, Captain Cook Bronze, True Square~s, True Thinline, HyperChrome, DiaStar Original~c, DiaStar 1~c
P: Captain Cook Diver
H: Centrix, Florence, Coupole Classic, Ceramica~t, Integral~t, Sintra~t, Golden Horse, Anatom~t, Jubilé
C: HyperChrome Chronograph, Captain Cook Chronograph

= Mido
P: Ocean Star 200, Ocean Star Decompression Timer 1961, Ocean Star 600 Chronometer, Ocean Star Tribute
S: Multifort Patrimony, Multifort TV Big Date~s, Multifort Skeleton Vertigo, Commander Big Date, Commander 1959, Powerwind
H: Baroncelli Heritage, Baroncelli Smiling Moon, Belluna, Rainflower
G: Ocean Star GMT

= Certina
P: DS Action Diver, DS Super PH500M, DS PH200M, DS PH1000M
S: DS-1, DS-1 Big Date, DS+, DS Podium, DS-2
C: DS Chronograph Automatic, DS-7 Chronograph, DS Rookie
H: DS Caimano, DS-8, DS Stella

= Frederique Constant
H: Classics Index Automatic, Slimline, Slimline Moonphase Manufacture, Classics Heart Beat, Classics Carrée~t, Art Déco
S: Highlife, Highlife Heart Beat, Vintage Rally
X: Highlife Perpetual Calendar, Slimline Perpetual Calendar, Classic Tourbillon Manufacture, Slimline Monolithic
G: Classic Worldtimer Manufacture
C: Flyback Chronograph Manufacture, Highlife Chronograph

= Alpina
A: Startimer Pilot, Startimer Pilot Heritage
P: Seastrong Diver 300, Seastrong Diver Extreme
S: Alpiner 4, Alpiner Extreme~c, Alpiner Heritage
G: Startimer Pilot GMT, Alpiner GMT

= Maurice Lacroix
S: Aikon Automatic, Aikon Quartz, Aikon Skeleton, Aikon #tide, 1975, Pontos S
P: Aikon Venturer, Pontos S Diver
H: Fiaba, Eliros, Les Classiques
C: Aikon Chronograph, Pontos Chronographe
X: Masterpiece Square Wheel, Masterpiece Mysterious Seconds, Masterpiece Gravity, Aikon Master Grand Date

= Raymond Weil
H: Millesime, Toccata, Maestro, Maestro Moonphase, Toccata Heritage~t, Parsifal, Noemia, Othello
S: Freelancer, Tango, Freelancer Skeleton
P: Freelancer Diver, Tango 300
C: Freelancer Chronographe, Nabucco, Millesime Chronographe

= Ebel
S: Sport Classic, 1911, 1911 Discovery, Discovery, Brasilia~t, X-1
C: 1911 Chronographe, Le Modulor, 1911 BTR, Sport Classic Chronographe
H: Beluga, Beluga Manchette~t, Wave, Classic Hexagon

= Corum
S: Admiral's Cup~o, Admiral 42~o, Admiral Legend 38~o, Bubble, Romulus
H: Golden Bridge~b, Golden Bridge Rectangle~t, Coin Watch, Feather Watch, Buckingham~s
X: Golden Bridge Tourbillon~b, Ti-Bridge~b, Bubble Skull
C: Admiral's Cup Chronographe~o, Admiral's Cup AC-One 45~o

= Franck Muller
H: Cintrée Curvex~b, Long Island~t, Master Square~s, Heart, Round, Conquistador~b, Casablanca~b, Galet
S: Vanguard~b, Vanguard Yachting~b, Conquistador Grand Prix~b, Skafander~b, Ironcroco~b
X: Crazy Hours~b, Vanguard Tourbillon~b, Secret Hours~b, Gravity~b, Aeternitas Mega~b, Master Banker~b, Double Mystery
C: Cintrée Curvex Chronographe~b, Vanguard Chronographe~b, Conquistador Cortez~s

= Roger Dubuis
X: Excalibur Spider Double Tourbillon, Excalibur Spider Huracán, Excalibur Monobalancier, Excalibur Knights of the Round Table, Excalibur Spider Pirelli, Excalibur Quatuor, Excalibur Blacklight
H: Hommage, Sympathie~c, Too Much~t, Velvet~b, MuchMore~t
S: Excalibur 42, Easy Diver, La Monégasque~c, Golden Square~s
C: Hommage Chronographe, Excalibur Spider Flyback Chronographe

= Parmigiani Fleurier
S: Tonda PF Micro-Rotor, Tonda PF Sport, Tonda GT, Tonda PF Automatic 36
H: Tonda 1950, Toric, Toric Petite Seconde, Kalpa~b, Kalpagraphe~b, Ovale Pantographe
X: Tonda PF Skeleton, Tonda PF Hijri Perpetual Calendar, Tonda PF Xiali Calendar, Tonda PF Flying Tourbillon, Tonda PF Annual Calendar, Bugatti Type 370~t
G: Tonda PF GMT Rattrapante, Tonda Hemispheres
C: Tonda PF Chronograph, Tonda GT Chronographe, Tonda PF Split Seconds Chronograph, Pershing

= Harry Winston
H: Premier, Avenue C~t, Avenue Classic~t, Emerald~t, Midnight
X: Opus 3~t, Opus 5, Opus 11, Histoire de Tourbillon, Project Z14, Ocean Tourbillon Big Date
C: Ocean Chronographe, Project Z
S: Ocean Triple Retrograde, Ocean Sport
G: Ocean Dual Time

= Chanel
H: Première~o, Première Édition Originale~o, Boy·Friend~t, Code Coco~t, Mademoiselle Privé, Camélia
S: J12, J12 Calibre 12.1, J12·20, J12 Phantom, J12 33 mm, J12 Paradoxe
X: J12 X-Ray, J12 Tourbillon volant, Monsieur de Chanel, Boy·Friend Squelette~t, J12 Phase de lune
C: J12 Chronographe
G: J12 GMT

= Dior
H: La D de Dior, Grand Soir, La Mini D de Dior, Gem Dior~s, Dior VIII, Dior VIII Grand Bal, Christal
S: Chiffre Rouge
C: Chiffre Rouge Chronographe

= Louis Vuitton
S: Tambour, Tambour Street Diver, Tambour Horizon, Voyager, Escale
X: Tambour Moon Mystérieuse, Tambour Spin Time, Tambour Curve GMT Flying Tourbillon, Voyager Skeleton, Tambour Taiko Spin Time
C: Tambour LV277, Tambour Chronographe
G: Escale Time Zone, Escale Worldtime

= Gucci
H: G-Timeless, G-Frame~t, Grip~c, 1921
S: 25H, Dive, G-Timeless Slim
X: 25H Tourbillon, G-Timeless Dancing Bees

= Tiffany & Co.
H: Atlas, Tiffany East West~t, Tiffany Eternity, Cocktail~t, CT60, Hardwear, Union Square~t
C: CT60 Chronograph, Mark T-57
X: CT60 Annual Calendar, Bird on a Rock

= Van Cleef & Arpels
H: Alhambra, Sweet Alhambra, Pierre Arpels, Cadenas~t, Charms, Perlée, Ruban Mystérieux
X: Lady Arpels Pont des Amoureux, Midnight Planétarium, Lady Arpels Planétarium, Lady Arpels Heures Florales, Lady Arpels Jour Nuit, Midnight Pierre Arpels Heure d'ici & Heure d'ailleurs

= Jacob & Co.
X: Astronomia Sky, Astronomia Solar, Astronomia Tourbillon, Bugatti Chiron Tourbillon~t, Bugatti Tourbillon~t, Opera Godfather, Twin Turbo Furious~b, Billionaire Watch~t, Casino Tourbillon, Oil Pump
S: Epic X, Epic X CR7, Palatial
C: Epic X Chrono, Epic SF24
G: Five Time Zone

= Jaquet Droz
H: Grande Seconde, Petite Heure Minute, Grande Seconde Quantième, Lady 8, Astrale
X: Loving Butterfly Automaton, The Charming Bird, Bird Repeater, Grande Seconde Moon, Grande Seconde Skelet-One, Eclipse
S: SW Steel

= Universal Genève
C: Compax « Nina Rindt », Compax « Evil Nina », Tri-Compax, Aero-Compax, Uni-Compax, Space-Compax
H: Polerouter, Polerouter Date, Golden Shadow, White Shadow, Gilt Shadow, Cabriolet~t, Disco Volante, Monodatic
P: Polerouter Sub
S: Polerouter Jet, Unisonic

= Heuer
C: Carrera#2447S, Carrera#2447N, Carrera#1153, Autavia#2446 Mk1, Autavia Viceroy#1163V~c, Autavia GMT#2446C, Monaco#1133G~s, Daytona#110.203, Skipper#7764, Solunar, Monza#150.501~c, Pasadena, Kentucky, Verona, Audax, Temporada
P: Diver Professional#844, Diver Professional 1000#980.013
N: Chronosplit~q

= Doxa
P: SUB 300, SUB 300T Professional, SUB 300 Carbon, SUB 200, SUB 600T, SUB 300β, SUB 250T GMT, Army
C: SUB 200 C-Graph, SUB 200 T.Graph
H: Grafic

= Zodiac
P: Super Sea Wolf 53, Super Sea Wolf Compression, Sea Wolf (1953), Super Sea Wolf 68
S: Olympos, Astrographic~c, Limited Edition Sherbet
G: Super Sea Wolf GMT, Aerospace GMT

= Aquastar
P: Deepstar 39, Deepstar II, Model 60, Benthos 500, Regatta

= Squale
P: 1521, 1545, 50 Atmos, Matic, Sub-39, 2002, 30 Atmos GMT

= Glycine
A: Airman, Airman DC-4, Airman Vintage « The Chief », Airman SST, Airman No. 1
P: Combat Sub, Combat Sub 39
S: Combat 6 Vintage

= Eterna
P: KonTiki Super, KonTiki Diver
S: KonTiki 1958, KonTiki Date, Royal KonTiki
H: 1948 Legacy, Eternity, Vaughan
C: KonTiki Chronograph

= Edox
P: Hydro-Sub, SkyDiver, Neptunian, CO-1, Delfin The Original
C: Chronorally, Chronoffshore-1
H: Les Vauberts, Les Bémonts, Geoscope

= Fortis
A: Flieger F-39, Flieger F-41, Flieger F-43 Triple-GMT, Stratoliner S-41, Flieger Automatic
C: Official Cosmonauts Chronograph, Stratoliner Parabola, B-42 Official Cosmonauts, Novonaut N-42
P: Marinemaster M-40, Marinemaster M-44

= Ball
S: Engineer III Marvelight, Engineer II, Engineer M Skindiver, Engineer Hydrocarbon AeroGMT II, Roadmaster Rescue Chronograph
P: Engineer Hydrocarbon DeepQUEST, Engineer Hydrocarbon Submarine Warfare, Roadmaster M Challenger
H: Trainmaster, Trainmaster Eternity, Fireman
G: Roadmaster Marine GMT, Engineer III Outlier

= Carl F. Bucherer
H: Manero AutoDate, Adamavi, Alacria~t, Pathos
S: Patravi ScubaTec Lady
P: Patravi ScubaTec, Patravi ScubaTec Black Manta
C: Manero Flyback, Patravi ChronoGrade, Heritage BiCompax Annual
X: Manero Peripheral, Manero Tourbillon DoublePeripheral, Patravi TravelTec

= Bovet
X: Récital 22 Grand Récital, Récital 26 Brainstorm, Récital 27, Récital 28 Prowess 1, Virtuoso VIII, Amadéo Fleurier, Récital 11 Miss Alexandra
H: 19Thirty, Pininfarina Tourbillon Ottanta

= Arnold & Son
X: Luna Magna, Perpetual Moon, DSTB, Time Pyramid, Globetrotter, Double Tourbillon Escapement Dual Time, Ultrathin Tourbillon, Nebula
H: HMS1, Eight-Day Royal Navy
S: Longitude

= Greubel Forsey
X: Double Tourbillon 30°, Tourbillon 24 Secondes, Quadruple Tourbillon, GMT Earth, Balancier Contemporain, Balancier Convexe S, Hand Made 1, Invention Piece 1, QP à Équation, Double Balancier

= De Bethune
X: DB25 Starry Varius, DB28, DB28XP, DB28 Steel Wheels, DB27 Titan Hawk, DB28 Kind of Two, DB25 Quantième perpétuel, DBD Digitale, DB29 Maxichrono
S: DB28GS Grand Bleu

= MB&F
X: Legacy Machine 1, Legacy Machine 2, Legacy Machine Perpetual, LM FlyingT, LM101, LM Split Escapement, Horological Machine N°1, Horological Machine N°3, Horological Machine N°4 Thunderbolt, HM5 On the Road, HM6 Space Pirate, HM7 Aquapod, HM9 Flow, HM10 Bulldog, HM11 Architect, M.A.D.1
C: LM Sequential EVO

= Urwerk
X: UR-100, UR-100V, UR-103, UR-105, UR-110, UR-120, UR-202, UR-210, UR-220, EMC, UR-111C, AMC

= Ressence
X: Type 1, Type 1 Slim, Type 2, Type 3, Type 5, Type 7, Type 8, Type 9

= Czapek
S: Antarctique, Antarctique Terre Adélie, Antarctique Passage de Drake, Antarctique Dark Sector
H: Quai des Bergues, Faubourg de Cracovie, Promenade
X: Place Vendôme Tourbillon, Antarctique Révélation, Antarctique Tourbillon
C: Antarctique Rattrapante

= Laurent Ferrier
H: Galet Micro-Rotor, Classic Origin, Classic Auto, Square Micro-Rotor~c
X: Galet Classic Tourbillon Double Spiral, Galet Annual Calendar School Piece, Classic Moon
S: Sport Auto, Grand Sport Tourbillon
G: Classic Traveller

= Kari Voutilainen
H: Vingt-8, 28ti, 28SC, KV20i, Masterpiece 7
X: Observatoire, Voutilainen 217QRS, World Timer

= Philippe Dufour
H: Simplicity 34, Simplicity 37
X: Duality, Grande et Petite Sonnerie

= Rexhep Rexhepi (Akrivia)
H: Chronomètre Contemporain, Chronomètre Contemporain II
X: AK-06, AK-05, Tourbillon Chiming Jump Hour
C: Chronographe Flyback Antimagnétique (Only Watch)

= Romain Gauthier
X: Logical One, Prestige HMS, Insight Micro-Rotor, Continuum

= Gronefeld
H: 1941 Remontoire, 1941 Principia
X: One Hertz, Parallax Tourbillon, 1969 DeltaWorks

= Ferdinand Berthoud
X: Chronomètre FB 1, Chronomètre FB 2RE, Chronomètre FB 3SPC

= Armin Strom
X: Mirrored Force Resonance, Gravity Equal Force, Dual Time Resonance, Tribute 1, Pure Resonance, Orbit

= Christiaan van der Klaauw
X: Planetarium, Real Moon Joure, Ariadne, Grand Planetarium Eccentric, Venus

= Chronoswiss
X: Régulateur, Flying Regulator, Opus, Open Gear ReSec, Delphis, Strike Two, SkelTec
C: Timemaster Chronographe, Klassik Chronograph
H: Orea, Sirius Artist

= Daniel Roth
X: Tourbillon Souscription, Tourbillon C187, Papillon, Rétrograde, Quantième perpétuel instantané, Ellipsocurvex
C: Chronographe C147

= Gérald Genta
X: Arena Bi-Retro, Octo Bi-Retro~o, Grande Sonnerie, Retro Mickey Mouse, Oursin, Minute Repeater
H: Gefica

= Gerald Charles
S: Maestro 2.0 Ultra-Thin~c, Maestro 3.0 Chronograph~c, Maestro 8.0 Squelette~c, Maestro GC Sport~c, Masterlink~c

= Hautlence
X: HL Classic~t, HLq, Linear Series 1~t, Vagabonde Series 4~t, HLXX~t, Sphere Series 1~t
S: Retrovision~t

= HYT
X: H1, H2, H3~t, H4, H0, Moon Runner, Hastroid, Skull

= Louis Moinet
X: Tempograph, Memoris, Spacewalker, Sideralis, Cosmopolis, Derrick Tourbillon, Time to Race
S: Impulsion

= Cvstos
S: Challenge~b, Challenge Jetliner~b, Metropolitan PS~b, The Time Keeper~b
C: Challenge Chrono~b, Chrono II~b

= Graham
C: Chronofighter Oversize, Chronofighter Vintage, Silverstone RS, Swordfish, Superlight Carbon
X: Geo.Graham Tourbillon, Geo.Graham The Moon

= Speake-Marin
X: Openworked Dual Time, Ripples~c, One & Two, Vintage, Resilience, Piccadilly, Art Series

= Artya
X: Purity Tourbillon, Son of a Gun, Curvy Purity, Son of Earth, Aqua

= Romain Jerome
X: Moon-DNA, Titanic-DNA, Space Invaders~c, Pac-Man Level III~c, Moon Invader, Skylab, Steampunk Auto
C: Arraw~c

= Angelus
C: Chronodate, Chronographe Médical, U30 Tourbillon Rattrapante, Instrument de Vitesse
X: U10 Tourbillon Lumière~t, U20, U40 Racing, U51 Diver Tourbillon, Datoluxe

= Moritz Grossmann
H: Benu, Atum, Tefnut, Index, Benu 37
X: Benu Tourbillon, Hamatic, Universalzeit, Backpage

= Habring²
C: Doppel-Felix, Chrono-Felix, Doppel 3, Oskar
H: Felix, Erwin, Josef

= Schwarz Etienne
H: Roma Synergy, Fiji Floral, Geometry
X: La Chaux-de-Fonds Tourbillon, Ode to the Seventies

= Petermann Bédat
X: Dead Beat Second#1967, Chronographe rattrapante#2941

= Berneron
H: Mirage 38, Mirage 34, Quantième annuel

= Roger W. Smith
H: Series 1, Series 2, Series 5 Open Dial
X: Series 3, Series 4

= Hajime Asaoka
X: Tourbillon Noir, Project T, Tourbillon Pura
C: Chronograph
H: Tsunami

= Naoya Hida
H: Type 1, Type 2, Type 3, Type 4, Type 5

= Kurono Tokyo
H: Classic 37, Grand Akane, Mori, Toki, Reiwa, Calligra
C: Chronograph 1, Chronograph 2

= Ming
H: 17.01, 17.06, 19.01, 27.01, 37.07 Mosaic, 37.05 Moonphase, 29.01 Worldtimer
P: 18.01 H41, 37.09 Bluefin
C: 20.01 Series 1

= Atelier Wen
S: Perception, Perception Millésime, Ancestra
H: Porcelain Odyssey

= Baltic
P: Aquascaphe Classic, Aquascaphe Dual-Crown, Aquascaphe Bronze, Aquascaphe Titanium
C: Bicompax 001, Bicompax 002, Tricompax
H: HMS 001, HMS 002, MR01, MR Roulette, Prismic
G: Aquascaphe GMT, Hermétique Tourer

= Furlan Marri
C: Mechaquartz « Mare Blu », Mechaquartz « Nero Sabbia », Mechaquartz « Tasti Tondi », Mechaquartz « Rosso Grigio »
H: Black Sector, Cornes de vache, Elm Disco Volante

= Serica
S: 4512 Field, 6190 Commando, 6190 TXD
P: 5303 Diver
G: 8315 GMT Travel Chronometer
H: 1174 Parade

= Farer
H: Lander, Beagle, Durham, Stanhope
P: Aqua Compressor
G: Lander IV GMT, Roché World Timer, Oxley GMT
C: Bernina Monopusher, Chrono-Contemporary, Segrave

= Christopher Ward
P: C60 Trident Pro 300, C60 Sealander, C65 Super Compressor, C60 Concept, C60 Lumière, C65 Trident Reef
S: The Twelve, The Twelve X, C63 Sealander
X: C1 Bel Canto, C1 Moonglow, C1 Moonphase
G: C63 Sealander GMT, C60 Trident GMT, C65 Dune GMT

= Studio Underd0g
C: 01SERIES « Watermel0n », 01SERIES « Desert Sky », 01SERIES « Mint Ch0c Chip », 01SERIES « G0ld Panda »
H: 02SERIES « Pink Lem0nade », 02SERIES « Field »

= Anordain
H: Model 1, Model 2, Model 3 Method, Model 1 Fumé

= Autodromo
C: Prototipo, Group C
S: Group B, Stradale, Intereuropa, Monoposto

= Bremont
A: MBII, MBIII, SOLO, ALT1-C, ALT1-P Pilot, Airco Mach 1, Martin-Baker I
P: Supermarine S300, Supermarine S500, Supermarine S502, Supermarine Waterman, Supermarine 2000
S: Broadsword, Terra Nova~c, Fury
C: Jaguar MKIII, ALT1-ZT, Terra Nova Chronograph~c

= Mühle-Glashütte
S: S.A.R. Rescue-Timer, Lunova, 29er, Sportivo Active
P: ProMare Go, ProMare Datum
H: Teutonia II, Teutonia IV, Panova
A: Terrasport

= Tutima
A: Grand Flieger Airport, Flieger, Grand Flieger Classic
C: M2 Chronograph, Flieger Chronograph 1941, NATO Chronograph#798
S: M2 Seven Seas, Sky
H: Patria, Hommage Répétition minutes

= Junghans
H: max bill Automatic, max bill Handaufzug, max bill Mega, Meister Classic, Meister Kalender, Form A
C: max bill Chronoscope, Meister Chronoscope, 1972 Chronoscope, Bundeswehr#J88
S: Force Mega Solar, 1972 Competition, Meister Pilot

= Laco
A: Augsburg, Aachen, München, Westerland, Paderborn, Memmingen, Leipzig, Augsburg 39, Aachen 39
P: Squad Amazonas

= Stowa
A: Flieger Klassik 40, Flieger Klassik 36, Flieger Verus 40
H: Antea Klassik 365, Antea KS, Antea Back to Bauhaus, Marine Klassik, Partitio
P: Prodiver
C: Flieger Chronograph 1938

= Steinhart
P: Ocean One, Ocean One Vintage Red, Ocean One Bronze, Triton
A: Nav B-Uhr 44, Nav B-Uhr 47
G: Ocean One GMT, Ocean One Titanium GMT

= Damasko
A: DA36, DA37, DA38, DA46, DK30
C: DC56, DC57, DC66, DC80
P: DSub1
H: DK32

= Hanhart
C: 417 ES, Pioneer MK I, Pioneer MK II, Pioneer TwinDicator, Primus Desert Pilot, Aquasteel
A: Preventor9

= Wempe
H: Zeitmeister, Chronometerwerke, Chronometerwerke Tonneau~b
S: Iron Walker, Iron Walker Automatic
C: Iron Walker Chronograph, Zeitmeister Chronograph

= MeisterSinger
H: No. 01, No. 03, Neo, Pangaea, Lunascope, Perigraph, Circularis
X: Salthora Meta, Bell Hora, Astroscope

= Kudoke
H: Kudoke 1, Kudoke 2, Kudoke 3
X: Real Skeleton, KudOktopus

= Davosa
P: Ternos Professional, Ternos Ceramic, Argonautic BG, Military
A: Newton Pilot, Pilot Day-Date

= Epos
H: Originale, Emotion 24H, Oeuvre d'Art, Sophistiquée Squelette
S: Sportive
P: Sportive Diver

= Titoni
S: Seascoper 300, Airmaster, Heritage Bumper, Seascoper 600, Impetus
H: Cosmo King, Slenderline, Space Star, Line 1919

= Perrelet
X: Turbine, Turbine XL, Lab Peripheral
H: First Class, Weekend
S: Turbine Carbon, Double Rotor

= Louis Erard
H: Excellence Émail Grand Feu, Heritage
X: Excellence Régulateur, Le Régulateur Alain Silberstein, Le Régulateur Vianney Halter, Le Semainier
C: Excellence Chrono Monopoussoir

= Favre-Leuba
P: Deep Blue, Bathy 120 MemoDepth~c, Raider Bathy, Chief~c
S: Sea-King, Harpoon
A: Bivouac 9000~c

= Nivada Grenchen
C: Chronomaster Aviator Sea Diver, Chronomaster « Broad Arrow », Chronoking, Datomaster
P: Depthomaster, Depthmaster « Pac-Man », F77 Diver
S: Antarctic, Antarctic Spider, Antarctic GMT, F77~n

= Vulcain
X: Cricket « The Presidents' Watch », Cricket Nautical, 50s Presidents' Cricket
P: Skindiver Nautique
S: Grand Prix
C: Chronograph 1970's

= Minerva
C: Pythagore Chronographe, Monopusher Calibre 13.20, Palladio
H: Pythagore

= Movado
H: Museum Classic, Museum Sport, Bold, Ermeto~t
C: Datron HS 360, M95, Heritage Calendoplan Chronographe
S: Kingmatic, Polyplan~t, Zenith Movado Astronic
P: Heritage Datron, Sub-Sea

= Concord
S: Mariner, Saratoga, C1
H: Delirium, Impresario

= Benrus
P: Type I, Type II, Ultra-Deep
C: Sky Chief
S: DTU-2A/P, Citation
H: Dial-O-Rama

= Bulova
S: Accutron Spaceview, Super Seville, Jet Star~c, Hack Watch, Surveyor
C: Lunar Pilot, Chronograph C « Stars and Stripes », Marine Star, Parking Meter, Racer
P: Oceanographer « Devil Diver », MIL-SHIPS
N: Computron~q
H: American Clipper, Joseph Bulova Commodore~t, Frank Sinatra
A: A-15 Pilot

= Timex
S: Marlin Automatic, Marlin Hand-Wound, Weekender, Expedition Scout, Q Timex Reissue, Q Timex Falcon Eye, MK1, Giorgio Galli S1, Giorgio Galli S2, Waterbury
P: Deep Water Reef 200, M79 Automatic
N: Ironman Triathlon, T80, Datalink
G: Q Timex GMT

= Marathon
P: GSAR, TSAR, MSAR, JSAR
S: GPM Mechanical, GPQ, Navigator
C: CSAR

= Luminox
P: Original Navy SEAL 3001, Navy SEAL 3500, Pacific Diver, Master Carbon SEAL
A: F-117 Nighthawk, Atacama Field

= Victorinox
S: I.N.O.X., I.N.O.X. Automatic, Maverick, Alliance, FieldForce, Journey 1884
P: Dive Pro, I.N.O.X. Professional Diver
A: AirBoss, Airboss Mechanical

= Garmin
N: fēnix 7, fēnix 8, epix Pro, Forerunner 965, Instinct 2, Venu 3, MARQ Athlete, MARQ Aviator, Descent Mk3, tactix 7, Enduro 3

= Norqain
S: Adventure Sport, Freedom 60, Wild ONE, Wild ONE Skeleton, Neverest
C: Adventure Sport Chrono, Freedom 60 Chrono, Independence Chrono
G: Freedom 60 GMT, Neverest GMT

= Formex
S: Essence, Essence Leggera, Stratos UTC, Field Automatic
P: Reef

= Delma
P: Blue Shark, Blue Shark III, Quattro, Shell Star, Periscope, Cayman
C: Continental, Santiago

= Eberhard & Co.
C: Chrono 4, Extra-fort, Tazio Nuvolari, Contograf, Chronographe 1887, Champion V
P: Scafograf 300, Scafograf 100
X: 8 Jours, Traversetolo

= Cuervo y Sobrinos
H: Prominente~t, Historiador, Esplendidos~t, Prominente Dualtime~t
P: Robusto Buceador
C: Historiador Racing

= Charriol
H: St-Tropez, Colvmbvs~t, Celtic, Forever
S: Actor~t, Rotonde

= Cyma
S: Watersport, Navystar
H: Cymaflex, Time-O-Vox

= Enicar
C: Sherpa Graph, Jet Graph, Aqua Graph
P: Sherpa Ultradive, Sherpa Super-Dive
G: Sherpa Guide, Sherpa Jet

= Gallet
C: MultiChron 12, Commander, MultiChron Yachting, Excel-O-Graph
A: Flying Officer

= Yema
P: Superman, Superman Heritage, Superman Bronze, Navygraf, Skin Diver Slim
C: Rallygraf, Yachtingraf, Speedgraf, Flygraf, Meangraf
G: Superman GMT, Navygraf GMT
S: Urban Field, Wristmaster

= Lip
S: Nautic-Ski, Nautic 3, Mach 2000 Dark Master~c, Himalaya, Grande Nautic Ski
H: T18~t, Dauphine, Churchill T18~t, De Gaulle, Général de Gaulle 40, Electronic
C: Rallye, Mach 2000 Chronographe~c, Genève Chronographe, Chronographe Tallon~c

= Pequignet
H: Rue Royale, Attitude, Royale Paris, Moorea
S: Concorde, Moorea Triomphe
X: Royale Saphir Phase de lune

= Leroy
X: Leroy 01, Osmior Tourbillon Régulateur
C: Chronomonopoussoir Chronomètre Observatoire
H: Marine Automatique, Osmior Bal du Temps

= Beaubleu
H: Union, Seconde Française, Vitruve, Ecce

= Reservoir
S: GT Tour, Longbridge, Supercharged, Airfight, Hydrosphere, Sonomaster Chronograph, Kanister, Popeye

= Trilobe
X: Les Matinaux, Nuit Fantastique, Une Folle Journée, L'Heure Exquise, Trente-Deux

= Rebellion
C: Predator 2.0 Chrono, Twenty-One
X: T-1000, Weap-One, Re-Volt~t, Magnum 540

= Pierre Kunz
X: Spirit of Challenge, Grande Complication, Red Shark, Infinity Looping

= De Grisogono
H: Instrumento Grande~t, Tondo by Night~b, New Retro~t, Sugar
X: Meccanico dG~t, Occhio Ripetizione Minuti
C: Instrumento Doppio Tre~t

= U-Boat
S: Classico, Flightdeck, Sommerso, Darkmoon, Doppiotempo
P: Capsoil, Chimera, U-42

= Anonimo
P: Nautilo, Professionale, Polluce, Hi-Dive
C: Militare Chrono, Epurato Chrono
S: Militare Automatic, Epurato

= Unimatic
P: Modello Uno U1, Modello Tre U3, U1 Classic
S: Modello Due U2, Modello Quattro U4

= Venezianico
P: Nereide, Nereide Tungsteno, Nereide Ultraleggero, Arsenale
H: Redentore, Redentore Riserva di Carica
C: Bucintoro
S: Arsenale Platinum

= Raketa
H: Copernicus, Zero, Avant-Garde, Classic
S: Polar, Big Zero, Russian Code, Submarine, Baikonur, Amphibia

= Lorca
G: Model No.1 GMT
C: Model No.2 Chronograph

= Clemence
S: Photic Diver, Munro

= Genus
X: GNS1.2, GNS Dragon

= Urban Jürgensen
H: Reference 8, 1140C, Alfred, Jules Collection
X: Reference 3, The Collection 1741, UJ-1, UJ-2, UJ-3

= Zeno-Watch
A: OS Pilot, Pilot Classic, Magellano
P: Army Diver
S: Godat, Oversized

`;
