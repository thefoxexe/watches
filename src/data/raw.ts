// Catalogue rédigé à la main.
// Les valeurs sont des ORDRES DE GRANDEUR du marché secondaire, en milliers de CHF,
// et non des relevés de transactions. Voir README, « Données de prix ».
//
// modèle|référence|début|fin|mm|boîtier|catégorie|dessin|prix public au lancement|valeurs
// valeurs : 2012, 2016, 2018, 2020, début 2022, mi-2023, début 2025, mi-2026 (vide = inconnu ou pas encore sorti)
// dessin : forme,lunette,cadran,index,complication,bracelet (voir components/WatchArt.tsx)
export const POINT_TIMES = [2012, 2016, 2018, 2020, 2022.2, 2023.5, 2025, 2026.5];

export const RAW: Record<string, string> = {
  Rolex: `
Submariner Date|126610LN|2020||41|Acier|Plongée|r,d:#15161a,#121317,d,D,b|8.9|,,,,15.5,12.6,12.2,12.6
Submariner Date « Starbucks »|126610LV|2020||41|Acier|Plongée|r,d:#17573a,#121317,d,D,b|9.3|,,,,20.5,15.2,13.8,14.2
Submariner|124060|2020||41|Acier|Plongée|r,d:#15161a,#121317,d,0,b|7.9|,,,,12.8,10.9,10.6,11
Submariner Date|116610LN|2010|2020|40|Acier|Plongée|r,d:#15161a,#121317,d,D,b|7.4|7,7.6,8.4,9.8,14.2,11.5,10.8,11
Submariner Date « Hulk »|116610LV|2010|2020|40|Acier|Plongée|r,d:#17573a,#1a6240,d,D,b|7.8|7.6,9,12.5,16.5,26,18.5,16.5,17
Submariner Date « Kermit »|16610LV|2003|2010|40|Acier|Plongée|r,d:#1f7a4a,#121317,d,D,b||6.5,8,11,13,20,15.5,13.5,14
Submariner Date|16610|1988|2010|40|Acier|Plongée|r,d:#15161a,#121317,d,D,b||4.8,5.6,7,8.2,11.8,9.6,9,9.2
Submariner|14060M|1999|2012|40|Acier|Plongée|r,d:#15161a,#121317,d,0,b||4.4,5.2,6.4,7.4,10.4,8.7,8.2,8.4
Submariner|5513|1962|1989|40|Acier|Plongée|r,d:#1b1a18,#1a1917,d,0,b||6,9,11.5,11,15,12.5,11.5,11.8
Submariner Date|1680|1967|1979|40|Acier|Plongée|r,d:#1b1a18,#1a1917,d,D,b||6.5,9.5,12,11.5,15.5,13,12,12.2
Submariner Date|126613LB|2020||41|Bicolore|Plongée|r,d:#1d3f8f,#1c469e,d,D,b|13.6|,,,,18.5,15,14.2,15
Submariner Date|126618LN|2020||41|Or jaune|Plongée|r,d:#15161a,#121317,d,D,b|35|,,,,46,37.5,37,43
Cosmograph Daytona|126500LN|2023||40|Acier|Chronographe|r,y:#15161a,#eeeeec,b,C,b|14.8|,,,,,31,28,28.5
Cosmograph Daytona|116500LN|2016|2023|40|Acier|Chronographe|r,y:#15161a,#eeeeec,b,C,b|11.8|,16,20,24,44,28.5,26,26.5
Cosmograph Daytona|116520|2000|2016|40|Acier|Chronographe|r,y:#b9bcc0,#121317,b,C,b||9.8,12.5,15,18,30,21.5,19.5,20
Cosmograph Daytona « Zenith »|16520|1988|2000|40|Acier|Chronographe|r,y:#b9bcc0,#eeeeec,b,C,b||10,15,20,21,38,29,27,28
Cosmograph Daytona « Paul Newman »|6239|1963|1969|37|Acier|Chronographe|r,y:#b9bcc0,#ece6d6,b,C,l:#2b2320||75,130,210,190,250,205,190,195
Cosmograph Daytona|126508|2023||40|Or jaune|Chronographe|r,y:#d9b45c,#1f6a45,b,C,b|37|,,,,,52,85,90
Cosmograph Daytona|116506|2013|2023|40|Platine|Chronographe|r,y:#6b4632,#a9cfdc,b,C,b|69|,68,72,78,155,108,100,110
GMT-Master II « Pepsi »|126710BLRO|2018||40|Acier|GMT|r,g:#b3202c/#21408f,#121317,d,G,b|9.1|,,17,18.5,28,20,18.5,20.5
GMT-Master II « Batgirl »|126710BLNR|2019||40|Acier|GMT|r,g:#21408f/#15161a,#121317,d,G,b|9.1|,,,14.5,22.5,16,14.6,15
GMT-Master II « Batman »|116710BLNR|2013|2019|40|Acier|GMT|r,g:#21408f/#15161a,#121317,d,G,b|8.6|,9.2,12,13.5,20.5,15.2,13.8,14.2
GMT-Master II « Sprite »|126720VTNR|2022||40|Acier|GMT|r,g:#1f6a45/#15161a,#121317,d,G,b|10.8|,,,,,19.5,16.2,16.5
GMT-Master II « Root Beer »|126711CHNR|2018||40|Bicolore|GMT|r,g:#5b3a29/#15161a,#121317,d,G,b|14.1|,,17,16.5,23.5,18.2,17.2,18.5
GMT-Master II|126710GRNR|2024||40|Acier|GMT|r,g:#7b7e84/#15161a,#121317,d,G,b|10.3|,,,,,,15,15.2
GMT-Master II|116710LN|2007|2019|40|Acier|GMT|r,d:#15161a,#121317,d,G,b||6.4,7,8.2,9.6,13.8,11.4,10.6,10.8
GMT-Master « Pepsi »|1675|1959|1980|40|Acier|GMT|r,g:#b3202c/#21408f,#1a1917,d,G,b||7,11,15,14.5,20,17,15.5,16
Explorer|124270|2021||36|Acier|Sport|r,p,#121317,a,0,b|6.7|,,,,10.4,8,7.3,7.5
Explorer|214270|2010|2021|39|Acier|Sport|r,p,#121317,a,0,b|5.8|4.9,5.2,5.9,6.8,9.4,7.9,7.2,7.4
Explorer II « Polar »|226570|2021||42|Acier|GMT|r,y:#b9bcc0,#f1f1ef,d,G,b|8.6|,,,,13.4,10.2,9.4,9.6
Sea-Dweller|126600|2017||43|Acier|Plongée|r,d:#15161a,#121317,d,D,b|10.7|,,12.5,11,15.5,12.8,11.8,12
Deepsea|136660|2022||44|Acier|Plongée|r,d:#15161a,#122a58,d,D,b|13.4|,,,,,14.2,13.2,13.4
Yacht-Master 40|126622|2019||40|Acier|Sport|r,y:#c4c7cb,#28457c,d,D,b|11.4|,,,11.2,16.4,12.6,11.4,12
Yacht-Master 42|226659|2019||42|Or gris|Sport|r,d:#15161a,#121317,d,D,u:#17181b|26.5|,,,26,37,28.5,26.5,30
Sky-Dweller|326934|2017|2023|42|Acier|Complication|r,f,#1f4c8f,b,G,b|13.9|,,19,17,28,20.5,18.8,19.2
Datejust 41|126334|2017||41|Acier|Habillée|r,f,#1f4c8f,b,D,b|8.9|,,9.3,9.2,14.6,11.4,10.8,11.2
Datejust 36|126234|2019||36|Acier|Habillée|r,f,#2f6b4c,b,D,b|7.6|,,,7.7,11.6,9.4,9,9.3
Datejust|1601|1959|1977|36|Acier|Habillée|r,f,#d9d6cd,b,D,b||2.2,2.6,3.2,3.6,5.2,4.6,4.4,4.6
Day-Date 40|228238|2015||40|Or jaune|Habillée|r,f,#d7b468,r,Y,b|34|,29,29.5,30,45,37.5,37,46
Day-Date 40|228206|2015||40|Platine|Habillée|r,p,#a9cfdc,r,Y,b|59|,47,46,46,72,54,50,58
Day-Date 36|18238|1988|2000|36|Or jaune|Habillée|r,f,#d7b468,b,Y,b||10,10.5,11.5,12.5,19,17,18,25
Oyster Perpetual 41 « Turquoise »|124300|2020||41|Acier|Sport|r,p,#76c5c4,b,0,b|5.9|,,,,27,15.5,12.6,13
Oyster Perpetual 36|126000|2020||36|Acier|Sport|r,p,#2f6b4c,b,0,b|5.4|,,,,10.8,7.8,6.9,7
Milgauss|116400GV|2007|2023|40|Acier|Sport|r,p,#26548f,b,0,b||5.6,6,6.8,7.6,11.8,9.6,9.4,9.8
Air-King|126900|2022||40|Acier|Aviation|r,p,#121317,a,0,b|7|,,,,,7.6,6.9,7
Land-Dweller 40|127334|2025||40|Acier|Sport|r,f,#eceae4,b,D,b|13.4|,,,,,,,31`,
  'Patek Philippe': `
Nautilus|5711/1A-010|2006|2021|40|Acier|Sport|n,p,#24486b,b,D,b||20,27,44,58,150,98,84,90
Nautilus|5711/1A-014|2021|2021|40|Acier|Sport|n,p,#5f6f4a,b,D,b|31|,,,,390,260,205,215
Nautilus|5811/1G-001|2022||41|Or gris|Sport|n,p,#24486b,b,D,b|61|,,,,,135,118,130
Nautilus Phases de lune|5712/1A-001|2006||40|Acier|Complication|n,p,#24486b,b,M,b||24,30,46,54,120,86,73,78
Nautilus Chronographe|5980/1A-001|2006|2014|40|Acier|Chronographe|n,p,#24486b,b,S,b||33,40,60,66,140,98,84,88
Nautilus Travel Time|5990/1A-001|2014|2021|40|Acier|GMT|n,p,#33363b,b,2,b|44|,45,63,72,170,115,97,102
Nautilus Quantième perpétuel|5740/1G-001|2018||40|Or gris|Complication|n,p,#24486b,b,P,b|110|,,140,135,250,185,160,170
Nautilus « Jumbo »|3700/1A|1976|1990|42|Acier|Sport|n,p,#2b3a48,b,D,b||28,42,68,78,175,128,112,118
Aquanaut|5167A-001|2007||40|Acier|Sport|n,p,#1b1c1f,a,D,u:#1b1c1f||14,17.5,27,34,82,55,48,51
Aquanaut Luce|5267/200A-001|2021||39|Acier|Sport|n,x,#1b1c1f,a,D,u:#1b1c1f|18|,,,,42,31,28,29
Aquanaut Travel Time|5164A-001|2011||41|Acier|GMT|n,p,#1b1c1f,a,G,u:#1b1c1f|29|27,30,43,50,110,74,64,68
Aquanaut Chronographe|5968A-001|2018||42|Acier|Chronographe|n,p,#1b1c1f,a,S,u:#d9642c|40|,,72,78,160,102,88,92
Calatrava|5196R-001|2004|2022|37|Or rose|Habillée|r,p,#dcd9d2,b,S,l:#4a2c1d||14,14.5,15,15,21,19,18,21
Calatrava Clous de Paris|6119G-001|2021||39|Or gris|Habillée|r,k,#3a3d42,b,S,l:#17181b|28|,,,,31,24.5,22.5,25
Calatrava Pilot Travel Time|5524G-001|2015||42|Or gris|Aviation|r,p,#24405e,a,2,l:#7a4a2a|45|,37,34,32,46,35,31,33
Calatrava|96|1932|1973|31|Or jaune|Habillée|r,p,#e6dfcc,b,S,l:#4a2c1d||10,11.5,12,12,15.5,15,14.5,17
Chronographe|5172G-010|2024||41|Or gris|Chronographe|r,p,#dfa08a,a,2,l:#33363b|77|,,,,,,62,64
Quantième perpétuel Chronographe|5270P-001|2018|2022|41|Platine|Complication|r,p,#dfa08a,a,P,l:#3f271b|175|,,150,140,190,160,148,152
Quantième perpétuel Chronographe|3970|1986|2004|36|Or jaune|Complication|r,p,#e6dfcc,b,P,l:#4a2c1d||62,75,82,88,135,130,125,132
Quantième annuel|5205G-013|2010||40|Or gris|Complication|r,p,#2b4f73,b,M,l:#17181b||26,25,25.5,26,39,32,29,32
Heure universelle|5230P-001|2022||39|Platine|GMT|r,p,#6d7f56,b,G,l:#30382c|72|,,,,,60,54,56
World Time|5131/1P-001|2017||40|Platine|GMT|r,p,#2a5f86,b,G,b|110|,,115,112,170,140,128,135
Cubitus|5821/1A-001|2024||45|Acier|Sport|s,p,#5f6f4a,b,D,b|35|,,,,,,78,62
Twenty~4|4910/1200A-010|1999||25|Acier|Habillée|t,x,#24486b,r,0,b||6.5,7,7.6,8,13,11.5,11,11.6
Grand Complication Répétition minutes|5178G-001|2017||40|Or gris|Complication|r,p,#efece4,b,S,l:#17181b||,,,330,410,385,365,380
Ellipse d'Or|3738/100J|1977|2008|36|Or jaune|Habillée|c,p,#1f3f78,b,0,l:#1b2540||7,7.5,8,8.5,13.5,13,13.5,17`,
  'Audemars Piguet': `
Royal Oak « Jumbo »|16202ST|2022||39|Acier|Sport|o,p,#24375c,b,D,b|33|,,,,120,78,66,68
Royal Oak « Jumbo »|15202ST|2000|2021|39|Acier|Sport|o,p,#24375c,b,D,b||14,24,42,52,125,76,64,66
Royal Oak|15500ST|2019|2022|41|Acier|Sport|o,p,#24375c,b,D,b|19|,,,29,62,42,36,37
Royal Oak|15510ST|2022||41|Acier|Sport|o,p,#24375c,b,D,b|25|,,,,64,46,39,40
Royal Oak|15400ST|2012|2019|41|Acier|Sport|o,p,#24375c,b,D,b|16|14,16.5,21,25,52,36,31,32
Royal Oak|15450ST|2012|2022|37|Acier|Sport|o,p,#e9e8e4,b,D,b|14.5|12,13.5,16,19,41,29,25.5,26
Royal Oak Chronographe|26331ST|2017|2022|41|Acier|Chronographe|o,p,#24375c,b,C,b|23.8|,,27,31,65,44,37,38
Royal Oak Chronographe|26240ST|2022||41|Acier|Chronographe|o,p,#1b1c1f,b,C,b|36|,,,,78,54,46,47
Royal Oak Quantième perpétuel|26574ST|2015||41|Acier|Complication|o,p,#24375c,b,P,b|64|,58,66,75,165,110,94,98
Royal Oak Quantième perpétuel|26579CE|2017|2022|41|Céramique|Complication|o,p,#1b1c1f,b,P,b|85|,,150,150,330,215,180,185
Royal Oak Double Balancier squelette|15407ST|2016||41|Acier|Complication|o,p,#62666c,b,K,b|41|,45,52,58,150,96,82,84
Royal Oak|5402ST|1972|1980|39|Acier|Sport|o,p,#2b3a48,b,D,b||15,28,42,50,125,82,70,73
Royal Oak Offshore « The Beast »|25721ST|1993|2012|42|Acier|Chronographe|o,p,#24375c,b,C,b||11,14,17,18,36,28,25,25.5
Royal Oak Offshore Chronographe|26470ST|2014|2021|42|Acier|Chronographe|o,p,#1b1c1f,a,C,u:#1b1c1f|25|,19,20,20.5,34,25,21,21
Royal Oak Offshore Diver|15720ST|2021||42|Acier|Plongée|o,p,#6a7355,b,D,u:#4d563c|24|,,,,33,24,20.5,20.5
Code 11.59|15210BC|2019||41|Or gris|Habillée|r,p,#23335a,b,D,l:#1b2540|26|,,,18.5,24,19.5,17.5,18.5
Code 11.59 Acier|15210ST|2023||41|Acier|Sport|r,p,#35563f,b,D,u:#35463a|24|,,,,,19.5,16.5,16.5`,
  'Vacheron Constantin': `
Overseas|4500V/110A-B128|2016||41|Acier|Sport|c,k,#23457f,b,D,b|21|,17,17,19.5,41,28,24,25
Overseas|4520V/210A-B128|2023||41|Acier|Sport|c,k,#23457f,b,D,b|24|,,,,,31,26.5,27.5
Overseas Chronographe|5500V/110A-B148|2016||42|Acier|Chronographe|c,k,#23457f,b,C,b|30|,25,24,26,54,37,32,33
Overseas Dual Time|7900V/110A-B334|2018||41|Acier|GMT|c,k,#23457f,b,G,b|24|,,24,25,48,34,29,30
Overseas Quantième perpétuel ultra-plat|4300V/120G-B945|2022||42|Or gris|Complication|c,k,#23457f,b,P,b|115|,,,,,108,98,105
Historiques 222|4200H/222J-B935|2022||37|Or jaune|Sport|c,k,#d7b468,b,D,b|63|,,,,,90,78,92
Historiques 222|4200H/222A-B934|2025||37|Acier|Sport|c,k,#23457f,b,D,b|31|,,,,,,55,52
222|44018|1977|1985|37|Acier|Sport|c,k,#2b3a48,b,D,b||9,13,22,30,75,60,54,55
Historiques American 1921|82035/000R-9359|2009||40|Or rose|Habillée|c,p,#efece4,a,S,l:#5a3320||22,21,20,20,33,30,28.5,31
Patrimony|81180/000R-9159|2004||40|Or rose|Habillée|r,p,#efece4,b,0,l:#5a3320||13,13,12.5,12.5,17.5,16,15.5,18.5
Fiftysix|4600E/000A-B442|2018||40|Acier|Habillée|r,p,#d9dadb,a,D,l:#4a2c1d|11.4|,,9,8.4,11.5,9.4,8.4,8.6
Traditionnelle Quantième complet|4010T/000R-B344|2018||41|Or rose|Complication|r,p,#efece4,b,M,l:#5a3320|38|,,30,28,36,31,28.5,31`,
  'A. Lange & Söhne': `
Lange 1|191.032|2015||39|Or rose|Habillée|r,p,#e2ded4,r,O,l:#5a3320|32|,27,25.5,25,37,33.5,31,34
Lange 1|101.021|1994|2015|39|Or jaune|Habillée|r,p,#e9e0c4,r,O,l:#4a2c1d||18,19.5,19,20,31,30,28,32
Zeitwerk|142.031|2022||42|Or gris|Complication|r,p,#1b1c1f,b,W,l:#17181b|100|,,,,,85,74,76
Datograph Up/Down|405.035|2012||41|Platine|Chronographe|r,p,#1b1c1f,b,2,l:#17181b|78|70,64,62,64,98,88,80,84
Datograph|403.035|1999|2012|39|Platine|Chronographe|r,p,#1b1c1f,r,2,l:#17181b||42,42,46,52,92,82,75,79
Odysseus|363.179|2019||41|Acier|Sport|r,p,#2b3f63,b,Y,b|28.8|,,,42,72,46,38,38.5
Saxonia Thin|201.027|2015||37|Or gris|Habillée|r,p,#e6e6e4,b,0,l:#17181b|14.5|,13,12.5,12.5,18,16.5,15.5,17.5
1815 Chronographe|414.028|2017||40|Or gris|Chronographe|r,p,#1b1c1f,a,2,l:#17181b|49|,,40,39,62,54,49,51
1815|235.032|2014||39|Or rose|Habillée|r,p,#e6e3da,a,S,l:#5a3320|22|,17,16.5,16.5,22.5,20.5,19,22`,
  Omega: `
Speedmaster Moonwatch|310.30.42.50.01.001|2021||42|Acier|Chronographe|r,y:#15161a,#131417,b,C,b|6.1|,,,,6.4,5.7,5.4,5.6
Speedmaster Moonwatch|310.30.42.50.01.002|2021||42|Acier|Chronographe|r,y:#15161a,#131417,b,C,b|7.2|,,,,7.3,6.5,6.1,6.3
Speedmaster Moonwatch|311.30.42.30.01.005|2014|2021|42|Acier|Chronographe|r,y:#15161a,#131417,b,C,b|4.6|,3.2,3.5,3.9,5.3,4.8,4.4,4.5
Speedmaster Moonwatch cadran blanc|310.30.42.50.04.001|2024||42|Acier|Chronographe|r,y:#15161a,#f1f1ef,b,C,b|7.9|,,,,,,7.5,7.6
Speedmaster Professional|145.022|1968|1981|42|Acier|Chronographe|r,y:#1b1a18,#1a1917,b,C,b||2.6,3.6,4.8,4.9,6.6,6,5.6,5.7
Speedmaster « Ed White »|105.003|1963|1969|40|Acier|Chronographe|r,y:#1b1a18,#1a1917,b,C,l:#2b2320||4.5,8,13,12.5,17,15,14,14.2
Speedmaster « Silver Snoopy »|310.32.42.50.02.001|2020||42|Acier|Chronographe|r,y:#1f4796,#d9dadb,b,C,l:#1f3f78|9.6|,,,,28,16.5,13.6,13.8
Speedmaster « Dark Side of the Moon »|311.92.44.51.01.003|2013||44|Céramique|Chronographe|r,y:#1a1b1e,#17181b,b,2,l:#1a1b1e|10.8|,7.6,7,7.2,9.4,8.2,7.6,7.6
Seamaster Diver 300M|210.30.42.20.03.001|2018||42|Acier|Plongée|r,d:#1f468f,#1f468f,d,D,b|5|,,3.9,3.8,5.1,4.5,4.2,4.3
Seamaster Diver 300M « 007 »|210.90.42.20.01.001|2020||42|Titane|Plongée|r,d:#4b3a2c,#46372a,d,0,b|9|,,,8.4,9.6,8,7.4,7.5
Seamaster Diver 300M|2531.80|1993|2006|41|Acier|Plongée|r,d:#1f468f,#1f468f,d,D,b||1.4,1.6,1.9,2.1,3.3,3,2.9,3
Seamaster 300|234.30.41.21.01.001|2021||41|Acier|Plongée|r,d:#15161a,#17181b,a,0,b|6.4|,,,,5.8,5,4.6,4.6
Planet Ocean 600M|215.30.44.21.01.001|2016||43|Acier|Plongée|r,d:#15161a,#15161a,a,D,b|6|,4.4,4.2,4.1,5.2,4.6,4.3,4.3
Aqua Terra|220.10.41.21.03.001|2017||41|Acier|Sport|r,p,#244c86,b,D,b|5.3|,,3.8,3.7,4.9,4.4,4.1,4.2
Constellation « Pie-Pan »|168.005|1961|1970|35|Acier|Habillée|r,p,#e1dccf,b,D,l:#4a2c1d||0.8,1,1.2,1.3,1.7,1.7,1.7,1.7
De Ville Trésor|435.13.40.21.03.001|2019||40|Acier|Habillée|r,p,#244c86,b,0,l:#1b2540|6.2|,,,4.4,5,4.3,3.9,3.9`,
  Cartier: `
Santos moyen modèle|WSSA0029|2018||35|Acier|Habillée|s,p,#ecebe7,r,0,b|6|,,5.1,5.2,7,6.4,6.1,6.5
Santos grand modèle|WSSA0018|2018||40|Acier|Habillée|s,p,#ecebe7,r,D,b|6.6|,,5.6,5.7,7.6,6.9,6.5,6.9
Santos Chronographe|WSSA0017|2019||43|Acier|Chronographe|s,p,#ecebe7,r,C,b|8.8|,,,7,8.6,7.6,7,7.2
Tank Must|WSTA0041|2021||34|Acier|Habillée|t,p,#ecebe7,r,0,l:#1b1c1f|2.7|,,,,2.8,2.6,2.5,2.7
Tank Louis Cartier|WGTA0011|2018||34|Or rose|Habillée|t,p,#ecebe7,r,0,l:#5a3320|11|,,8.4,8.2,10.8,10,10,12
Tank Française|WSTA0074|2023||37|Acier|Habillée|t,p,#dfe0e0,r,D,b|6|,,,,,5.2,4.9,5.1
Tank Américaine|WSTA0083|2023||44|Acier|Habillée|t,p,#dfe0e0,r,0,l:#1b1c1f|6|,,,,,5,4.7,4.9
Tank Normale|WGTA0109|2023||33|Or jaune|Habillée|t,p,#ecebe7,r,0,l:#5a3320|30|,,,,,34,31,34
Tank Cintrée|WGTA0055|2021||46|Or jaune|Habillée|t,p,#eee7d3,r,0,l:#5a3320|25|,,,,47,42,40,43
Ballon Bleu 40|WSBB0039|2021||40|Acier|Habillée|r,p,#dfe0e0,r,D,l:#1b1c1f|5.6|,,,,5.4,4.9,4.6,4.8
Panthère moyen modèle|WSPN0007|2017||27|Acier|Habillée|s,p,#ecebe7,r,0,b|3.7|,,3.4,3.5,4.8,4.5,4.4,4.8
Panthère|WGPN0009|2017||27|Or jaune|Habillée|s,p,#ecebe7,r,0,b|22|,,18.5,18.5,24,23,24,31
Pasha 41|WSPA0009|2020||41|Acier|Sport|r,p,#e7e7e5,a,D,b|6.2|,,,,6.4,5.6,5.2,5.4
Santos-Dumont|WSSA0022|2019||43|Acier|Habillée|s,p,#dfe0e0,r,0,l:#1b2540|3.7|,,,3.2,3.9,3.6,3.5,3.7
Crash|WGCH0006|2019||38|Or rose|Habillée|b,p,#ecebe7,r,0,l:#5a3320||,,,75,190,165,150,165`,
  'Jaeger-LeCoultre': `
Reverso Classic Small Seconds|Q3858522|2016||45|Acier|Habillée|v,p,#e1e1df,a,S,l:#1b1c1f|7.6|,5.6,5.3,5.3,6.8,6.3,5.9,6
Reverso Tribute Small Seconds|Q397848J|2016||45|Acier|Habillée|v,p,#1e3a6e,b,S,l:#1b2540|8.1|,6,5.8,6,8,7.3,6.9,7
Reverso Tribute Monoface|Q713842J|2021||40|Acier|Habillée|v,p,#35563f,b,0,l:#2f4a37|7.6|,,,,8.2,7.2,6.7,6.8
Reverso Tribute Duoface|Q3988482|2018||47|Acier|GMT|v,p,#1e3a6e,b,S,l:#1b2540|11.5|,,8.8,8.7,11.2,10,9.3,9.4
Master Control Date|Q4018420|2020||40|Acier|Habillée|r,p,#dcdcd9,b,D,l:#7a4a2a|7.2|,,,5.7,6.6,5.9,5.4,5.5
Master Ultra Thin Moon|Q1368430|2013||39|Acier|Complication|r,p,#dcdcd9,b,M,l:#1b1c1f|8.6|,6.2,6,6,7.9,7.1,6.6,6.7
Polaris Date|Q9068670|2018||42|Acier|Plongée|r,p,#17181b,a,D,u:#1b1c1f|8|,,6,5.6,7,6,5.5,5.5
Memovox Polaris|E859|1965|1970|42|Acier|Plongée|r,p,#1a1917,b,0,l:#2b2320||10,15,17,16.5,21,19,17.5,17.8`,
  IWC: `
Portugieser Chronographe|IW371605|2020||41|Acier|Chronographe|r,p,#1f3f78,a,V,l:#1b1c1f|7.6|,,,6.1,7.3,6.4,6,6.1
Portugieser Chronographe|IW371446|1998|2020|41|Acier|Chronographe|r,p,#ecebe7,a,V,l:#1b1c1f||4.4,4.6,4.7,4.8,5.9,5.3,5,5.1
Portugieser Automatic 42|IW501701|2024||42|Or rose|Habillée|r,p,#1b1c1f,a,2,l:#1b1c1f|26|,,,,,,20,22
Portugieser Quantième perpétuel|IW503401|2020||44|Acier|Complication|r,p,#1f3f78,a,P,l:#1b1c1f|24|,,,,23,19.5,17.8,18
Pilot's Watch Mark XVIII|IW327009|2016|2022|40|Acier|Aviation|r,p,#17181b,a,D,l:#1b1c1f|4|,3,2.9,2.9,3.6,3.3,3.1,3.1
Pilot's Watch Mark XX|IW328201|2022||40|Acier|Aviation|r,p,#17181b,a,D,l:#1b1c1f|5|,,,,,4.3,4,4
Grande Montre d'Aviateur 43|IW329301|2021||43|Acier|Aviation|r,p,#17181b,a,0,l:#4a2c1d|8.3|,,,,8.2,6.9,6.3,6.3
Pilot's Chronographe Top Gun|IW389101|2019||44|Céramique|Aviation|r,p,#17181b,a,C,u:#1b1c1f|8.9|,,,7,8.4,7.2,6.6,6.6
Ingenieur Automatic 40|IW328903|2023||40|Acier|Sport|c,k,#4e8a8c,b,D,b|11.7|,,,,,11.5,9,8.9
Ingenieur SL « Jumbo »|1832|1976|1983|40|Acier|Sport|c,k,#2a2b2e,b,D,b||6,9.5,14,15,27,24,22,22.5
Portofino Automatic|IW356501|2011||40|Acier|Habillée|r,p,#e7e7e5,b,D,l:#1b1c1f||3,2.9,2.8,2.8,3.4,3.2,3,3`,
  Panerai: `
Luminor Marina|PAM01312|2016||44|Acier|Plongée|c,p,#17181b,a,S,l:#7a4a2a|7.2|,5.4,5,4.8,6,5.3,4.9,4.9
Luminor Base Logo|PAM01086|2018||44|Acier|Plongée|c,p,#17181b,a,0,l:#7a4a2a|4.6|,,3.7,3.5,4.4,3.9,3.6,3.6
Submersible|PAM00683|2019||42|Acier|Plongée|c,d:#2a2b2e,#17181b,d,S,u:#1b1c1f|8.5|,,,6.2,7.6,6.6,6,6
Submersible Bronzo|PAM00968|2019||47|Bronze|Plongée|c,d:#5a4028,#4d3626,d,S,l:#4a2c1d|15.5|,,,12.8,16.5,12.8,11.4,11.3
Radiomir|PAM00210|2005|2020|45|Acier|Habillée|c,p,#17181b,a,0,l:#4a2c1d||3.6,3.4,3.3,3.2,4,3.7,3.5,3.5`,
  Tudor: `
Black Bay 58|79030N|2018||39|Acier|Plongée|r,d:#17181b,#17181b,d,0,b|3.4|,,3.7,3.2,3.9,3.1,2.9,2.9
Black Bay 58 « Navy Blue »|79030B|2020||39|Acier|Plongée|r,d:#22406f,#22406f,d,0,b|3.5|,,,3.5,3.9,3.1,2.9,2.9
Black Bay 41|79230R|2016||41|Acier|Plongée|r,d:#7a1f2b,#17181b,d,0,b|3.5|,3,2.8,2.6,3.3,2.8,2.6,2.6
Black Bay GMT|79830RB|2018||41|Acier|GMT|r,g:#8a2632/#27447a,#17181b,d,G,b|3.7|,,4.2,3.4,4.2,3.4,3.1,3.1
Black Bay Chrono|79360N|2021||41|Acier|Chronographe|r,y:#17181b,#eeeeec,d,2,b|4.8|,,,,5.8,4.4,4.1,4.1
Black Bay 54|79000N|2023||37|Acier|Plongée|r,d:#17181b,#17181b,d,0,b|3.6|,,,,,3.4,3,3
Pelagos|25600TN|2015||42|Titane|Plongée|r,d:#17181b,#17181b,d,D,b|4.1|,3.2,3.1,3,3.7,3.3,3.1,3.1
Pelagos 39|25407N|2022||39|Titane|Plongée|r,d:#17181b,#17181b,d,0,b|4.2|,,,,,3.7,3.3,3.3
Ranger|79950|2022||39|Acier|Sport|r,p,#17181b,a,0,b|2.8|,,,,,2.4,2.2,2.2
Submariner « Snowflake »|94010|1975|1983|40|Acier|Plongée|r,d:#22406f,#22406f,d,0,b||3,6.5,9.5,9.5,13,11.5,10.5,10.7`,
  'TAG Heuer': `
Monaco Calibre 11|CAW211P.FC6356|2015||39|Acier|Chronographe|s,p,#1f468f,b,2,l:#1b2540|5.4|,4.2,4.1,4.3,5.5,4.9,4.6,4.6
Monaco « Steve McQueen »|1133B|1969|1975|39|Acier|Chronographe|s,p,#1f468f,b,2,l:#1b1c1f||7.5,13,20,21,32,27,24,24.5
Carrera Chronographe « Glassbox »|CBS2210.FC6534|2023||39|Acier|Chronographe|r,p,#17181b,b,C,l:#1b1c1f|6.3|,,,,,5.2,4.5,4.5
Carrera|2447N|1963|1970|36|Acier|Chronographe|r,p,#1a1917,b,C,l:#2b2320||3.5,6,8.5,8,11,9.5,8.6,8.7
Aquaracer Professional 300|WBP201B.BA0632|2021||43|Acier|Plongée|r,d:#1f3f78,#1f3f78,b,D,b|2.9|,,,,2.5,2.2,2,2`,
  Breitling: `
Navitimer B01 Chronograph 43|AB0138211B1P1|2022||43|Acier|Aviation|r,y:#17181b,#17181b,b,C,l:#1b1c1f|8.7|,,,,8.2,6.8,6.2,6.2
Navitimer|806|1954|1975|41|Acier|Aviation|r,y:#17181b,#1a1917,a,C,l:#2b2320||2,3.2,4.2,4.2,5.6,5,4.7,4.7
Superocean Heritage B20 42|AB2010121B1A1|2017||42|Acier|Plongée|r,d:#17181b,#17181b,b,D,b|4.7|,,3.5,3.2,3.9,3.4,3.1,3.1
Chronomat B01 42|AB0134101C1A1|2020||42|Acier|Chronographe|r,d:#aeb2b7,#1f468f,b,C,b|8|,,,6.6,7.3,6.1,5.5,5.5
Premier B01 Chronograph 42|AB0145331K1P1|2021||42|Acier|Chronographe|r,p,#dfa08a,a,2,l:#5a3320|8.4|,,,,7.4,6.2,5.6,5.6`,
  Zenith: `
Chronomaster Sport|03.3100.3600/69.M3100|2021||41|Acier|Chronographe|r,y:#17181b,#eeeeec,b,C,b|9.6|,,,,11,8.4,7.3,7.2
Chronomaster Original|03.3200.3600/69.M3200|2021||38|Acier|Chronographe|r,p,#eeeeec,b,C,b|8.6|,,,,8,6.7,6.1,6.1
El Primero|A386|1969|1972|38|Acier|Chronographe|r,p,#eeeeec,b,C,l:#1b1c1f||5.5,9.5,13.5,13,17.5,15.5,14.5,14.7
Defy Skyline|03.9300.3620/51.I001|2022||41|Acier|Sport|o,p,#24486b,b,S,b|8.4|,,,,,6.6,5.6,5.5
Defy Extreme|95.9100.9004/01.I001|2021||45|Titane|Chronographe|o,p,#62666c,b,K,u:#1b1c1f|17.9|,,,,15,12,10.5,10.4`,
  'Richard Mille': `
RM 011 Felipe Massa|RM011|2007|2018|50|Titane|Chronographe|b,p,#33363b,a,K,u:#1b1c1f||62,80,105,115,260,195,165,170
RM 11-03|RM11-03|2016||50|Titane|Chronographe|b,p,#33363b,a,K,u:#1b1c1f|155|,150,185,205,400,300,255,260
RM 035 Rafael Nadal|RM035-02|2016||50|Carbone|Sport|b,p,#8d2028,a,K,u:#8d2028|125|,120,150,185,420,300,255,260
RM 055 Bubba Watson|RM055|2012||50|Céramique|Sport|b,p,#e4e4e2,a,K,u:#ecebe7|98|,85,105,125,290,205,175,180
RM 67-01 Extra-plate|RM67-01|2016||48|Titane|Habillée|b,p,#62666c,a,K,u:#1b1c1f|80|,78,95,110,230,175,150,155
RM 27-04 Tourbillon Rafael Nadal|RM27-04|2020||48|Carbone|Complication|b,p,#2f6b80,a,T,u:#d8a52c|1000|,,,,2100,1900,1800,1850`,
  Hublot: `
Big Bang Original|301.SB.131.RX|2005||44|Acier|Chronographe|o,p,#1b1c1f,a,C,u:#1b1c1f||8.5,8,7.6,7.2,9.4,8.2,7.2,7
Big Bang Unico|441.NX.1170.RX|2018||42|Titane|Chronographe|o,p,#33363b,a,K,u:#1b1c1f|18|,,13.5,12.4,15.5,12.8,11,10.8
Classic Fusion|542.NX.1171.RX|2010||42|Titane|Habillée|o,p,#1b1c1f,b,D,u:#1b1c1f||4.9,4.6,4.5,4.4,5.8,5.1,4.6,4.5
Big Bang Integral|451.NX.1170.NX|2020||42|Titane|Chronographe|o,p,#33363b,b,K,b|19.9|,,,,17.5,14,12,11.8`,
  'F.P. Journe': `
Chronomètre Bleu|CB|2009||39|Tantale|Habillée|r,p,#1f4bb0,a,S,l:#5a3320||16,19,25,33,95,72,72,85
Chronomètre Souverain|CS|2005|2023|40|Platine|Habillée|r,p,#dcdcd9,a,S,l:#1b1c1f||17,18.5,22,26,62,58,60,68
Octa Automatique Lune|AL|2003||40|Platine|Complication|r,p,#dcdcd9,a,O,l:#5a3320||20,22,27,31,74,68,70,78
Élégante 48|ELT48|2014||48|Titane|Habillée|t,p,#f1f1ef,a,S,u:#1b1c1f|11.5|,11,12,15,48,37,35,37
Chronomètre à Résonance|RN|2000|2019|40|Platine|Complication|r,p,#dcdcd9,a,2,l:#5a3320||42,50,72,90,235,215,220,250`,
  Breguet: `
Classique 5157|5157BB/11/9V6|2007||38|Or gris|Habillée|r,k,#dcdcd9,r,0,l:#1b1c1f||9.5,9,8.6,8.4,11,10.2,9.6,11
Classique Phases de lune 7137|7137BB/Y5/9VU|2020||39|Or gris|Complication|r,k,#2b4f86,r,M,l:#1b2540|39|,,,,28,24.5,22.5,24
Type XX|2057ST/92/3WU|2023||42|Acier|Aviation|r,d:#aeb2b7,#17181b,a,2,l:#1b1c1f|18|,,,,,12.8,11,10.9
Marine|5517TI/Y1/9ZU|2018||40|Titane|Sport|r,k,#2b4f86,r,D,l:#1b2540|17.8|,,12.5,11,13.6,11.6,10.3,10.2
Tradition|7097BB/G1/9WU|2015||40|Or gris|Complication|r,k,#62666c,r,O,l:#1b1c1f|31|,21,19.5,18.5,23.5,21,19,20.5`,
  Blancpain: `
Fifty Fathoms Automatique|5015-1130-52A|2007||45|Acier|Plongée|r,d:#17181b,#17181b,a,D,u:#1b1c1f||8.8,8.6,8.4,8.6,12,10.4,9.6,9.6
Fifty Fathoms Bathyscaphe|5000-1110-B52A|2013||43|Acier|Plongée|r,d:#33363b,#33363b,d,D,u:#1b1c1f|9.4|,6.6,6.3,6.2,7.9,7,6.4,6.4
Villeret Quantième complet|6654-1127-55B|2011||40|Acier|Complication|r,p,#efeeea,r,M,l:#1b1c1f||7.8,7.4,7.2,7.1,8.9,8,7.4,7.5
Scuba Fifty Fathoms|5035-0100-B52A|2023||42|Céramique|Plongée|r,d:#1f468f,#2f6fae,d,D,u:#1f468f|0.39|,,,,,0.38,0.3,0.28`,
  Chopard: `
Alpine Eagle 41|298600-3001|2019||41|Acier|Sport|c,p,#3d5f86,r,D,b|12.8|,,,11.2,14.5,11.6,10.3,10.4
L.U.C XPS 1860|168592-3001|2016||40|Acier|Habillée|r,p,#c9cbcd,b,S,l:#1b1c1f|8|,6,5.8,5.7,7.4,7.8,7.6,7.8
Mille Miglia Classic Chronograph|168619-3001|2023||40|Acier|Chronographe|r,p,#17181b,a,C,l:#5a3320|8.8|,,,,,6.4,5.6,5.6`,
  Piaget: `
Polo Date|G0A41002|2016||42|Acier|Sport|c,p,#24486b,b,D,b|9.6|,7.6,7,6.8,9.2,8,7.2,7.3
Polo 79|G0A49150|2024||38|Or jaune|Sport|r,p,#d7b468,b,0,b|68|,,,,,,63,78
Altiplano|G0A44051|2017||40|Or gris|Habillée|r,p,#1f4a8a,b,0,l:#1b2540|23|,,14.5,13.6,17.5,15.5,14.2,16`,
  'Girard-Perregaux': `
Laureato 42|81010-11-431-11A|2017||42|Acier|Sport|o,k,#24486b,b,D,b|11|,,8,7.6,12.6,9.6,8.4,8.4
Laureato 38|81005-11-131-11A|2017||38|Acier|Sport|o,k,#dcdcd9,b,D,b|10.4|,,7.4,7,11,8.8,7.7,7.7`,
  'H. Moser & Cie': `
Streamliner Centre Seconds|6200-1200|2020||40|Acier|Sport|c,p,#2f5f49,b,0,b|21.9|,,,,27,20.5,17.5,17.3
Pioneer Centre Seconds|3200-1200|2015||43|Acier|Sport|r,p,#2b4f86,b,0,u:#1b1c1f|11.9|,8.5,8,8,11.5,9.6,8.6,8.5
Endeavour Centre Seconds Vantablack|1200-1204|2020||40|Acier|Habillée|r,p,#08080a,b,0,l:#33363b|20|,,,,18,15,13.2,13`,
  'Grand Seiko': `
Snowflake|SBGA211|2017||41|Titane|Sport|r,p,#f1f3f4,b,D,b|5.8|,,3.9,3.9,4.8,4.3,3.9,3.9
White Birch|SLGH005|2021||40|Acier|Sport|r,p,#eceff0,b,D,b|9.3|,,,,8,6.7,6,6
Shunbun|SBGA413|2019||40|Titane|Sport|r,p,#ecd9da,b,D,b|6.3|,,,4.9,5.8,5,4.5,4.5
Omiwatari|SBGY007|2021||39|Acier|Habillée|r,p,#cfe0ea,b,0,l:#1b1c1f|8.3|,,,,7.3,6.2,5.6,5.6`,
  Tissot: `
PRX Powermatic 80|T137.407.11.041.00|2021||40|Acier|Sport|c,p,#24486b,b,D,b|0.69|,,,,0.62,0.54,0.48,0.47
Le Locle Powermatic 80|T006.407.11.033.00|2013||39|Acier|Habillée|r,p,#ecebe7,r,D,b|0.65|,0.42,0.4,0.38,0.42,0.4,0.38,0.38`,
  Longines: `
Spirit Zulu Time 39|L3.802.4.53.6|2023||39|Acier|GMT|r,d:#17181b,#17181b,a,G,b|3.1|,,,,,2.5,2.2,2.2
Legend Diver|L3.774.4.50.0|2007|2023|42|Acier|Plongée|r,p,#17181b,a,D,l:#1b1c1f||1.4,1.4,1.4,1.4,1.7,1.6,1.5,1.5
HydroConquest 41|L3.781.4.96.6|2018||41|Acier|Plongée|r,d:#1f3f78,#1f3f78,a,D,b|1.5|,,1.1,1,1.2,1.1,1,1
Master Collection Phases de lune|L2.909.4.78.3|2017||40|Acier|Complication|r,p,#ecebe7,a,M,l:#4a2c1d|2.5|,,1.7,1.6,1.9,1.8,1.7,1.7`,
  Swatch: `
MoonSwatch Mission to the Moon|SO33M100|2022||42|Biocéramique|Chronographe|r,y:#33363b,#33363b,b,C,u:#1b1c1f|0.25|,,,,0.55,0.26,0.21,0.2`,
  'Ulysse Nardin': `
Freak X|2303-270/03|2019||43|Titane|Complication|r,p,#24486b,b,T,l:#1b2540|21|,,,15.5,18,14.5,12.6,12.4
Diver 42|8163-175/92|2018||42|Titane|Plongée|r,d:#1f3f78,#1f3f78,a,D,u:#1b2540|6.4|,,,4.4,5.2,4.5,4,4`,
  Bulgari: `
Octo Finissimo Automatique|103297|2017||40|Titane|Sport|o,p,#8b8e92,a,S,b|13.9|,,10.8,10,15.5,12.4,11,11
Serpenti Tubogas|SP35C6SS|2009||35|Acier|Habillée|r,x,#24262a,r,0,b||4.6,4.6,4.8,4.8,6.2,5.9,5.8,6`,
  Hermès: `
H08|049427WW00|2021||39|Titane|Sport|s,p,#33363b,a,D,u:#1b1c1f|5.3|,,,,5.6,4.7,4.3,4.3
Arceau L'heure de la lune|W053275WW00|2019||43|Or gris|Complication|r,p,#2a3350,b,2,l:#1b1c1f|25|,,,24,33,28,25.5,26.5`,
};
