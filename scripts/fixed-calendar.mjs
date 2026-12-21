// General Roman Calendar + US Proper Calendar, maintained against USCCB 2026–28.
// Rows: MM-DD|rank code S/F/M/O|color code W/R|celebration.
// Optional alternatives are separate rows, in preferred display order.
// See README for the source URLs and precedence rules.
const records = `
01-01|S|W|Mary, the Holy Mother of God
01-02|M|W|Saints Basil the Great and Gregory Nazianzen
01-03|O|W|The Most Holy Name of Jesus
01-04|M|W|Saint Elizabeth Ann Seton
01-05|M|W|Saint John Neumann
01-06|O|W|Saint André Bessette
01-07|O|W|Saint Raymond of Penyafort
01-13|O|W|Saint Hilary
01-17|M|W|Saint Anthony, Abbot
01-20|O|R|Saint Fabian
01-20|O|R|Saint Sebastian
01-21|M|R|Saint Agnes
01-23|O|R|Saint Vincent, Deacon and Martyr
01-23|O|W|Saint Marianne Cope
01-24|M|W|Saint Francis de Sales
01-25|F|W|The Conversion of Saint Paul
01-26|M|W|Saints Timothy and Titus
01-27|O|W|Saint Angela Merici
01-28|M|W|Saint Thomas Aquinas
01-31|M|W|Saint John Bosco
02-02|F|W|The Presentation of the Lord
02-03|O|R|Saint Blaise
02-03|O|W|Saint Ansgar
02-05|M|R|Saint Agatha
02-06|M|R|Saint Paul Miki and Companions
02-08|O|W|Saint Jerome Emiliani
02-08|O|W|Saint Josephine Bakhita
02-10|M|W|Saint Scholastica
02-11|O|W|Our Lady of Lourdes
02-14|M|W|Saints Cyril and Methodius
02-17|O|W|Seven Holy Founders of the Servite Order
02-21|O|W|Saint Peter Damian
02-22|F|W|The Chair of Saint Peter
02-23|M|R|Saint Polycarp
02-27|O|W|Saint Gregory of Narek
03-03|O|W|Saint Katharine Drexel
03-04|O|W|Saint Casimir
03-07|M|R|Saints Perpetua and Felicity
03-08|O|W|Saint John of God
03-09|O|W|Saint Frances of Rome
03-17|O|W|Saint Patrick
03-18|O|W|Saint Cyril of Jerusalem
03-19|S|W|Saint Joseph, Spouse of the Blessed Virgin Mary
03-23|O|W|Saint Turibius of Mogrovejo
03-25|S|W|The Annunciation of the Lord
04-02|O|W|Saint Francis of Paola
04-04|O|W|Saint Isidore of Seville
04-05|O|W|Saint Vincent Ferrer
04-07|M|W|Saint John Baptist de la Salle
04-13|O|R|Saint Martin I
04-21|O|W|Saint Anselm
04-23|O|R|Saint George
04-23|O|R|Saint Adalbert
04-24|O|R|Saint Fidelis of Sigmaringen
04-25|F|R|Saint Mark, Evangelist
04-28|O|R|Saint Peter Chanel
04-28|O|W|Saint Louis Grignion de Montfort
04-29|M|W|Saint Catherine of Siena
04-30|O|W|Saint Pius V
05-01|O|W|Saint Joseph the Worker
05-02|M|W|Saint Athanasius
05-03|F|R|Saints Philip and James, Apostles
05-10|O|W|Saint John of Ávila
05-10|O|W|Saint Damien de Veuster
05-12|O|R|Saints Nereus and Achilleus
05-12|O|R|Saint Pancras
05-13|O|W|Our Lady of Fatima
05-14|F|R|Saint Matthias, Apostle
05-15|O|W|Saint Isidore the Farmer
05-18|O|R|Saint John I
05-20|O|W|Saint Bernardine of Siena
05-21|O|R|Saint Christopher Magallanes and Companions
05-22|O|W|Saint Rita of Cascia
05-25|O|W|Saint Bede the Venerable
05-25|O|W|Saint Gregory VII
05-25|O|W|Saint Mary Magdalene de' Pazzi
05-26|M|W|Saint Philip Neri
05-27|O|W|Saint Augustine of Canterbury
05-29|O|W|Saint Paul VI
05-31|F|W|The Visitation of the Blessed Virgin Mary
06-01|M|R|Saint Justin, Martyr
06-02|O|R|Saints Marcellinus and Peter
06-03|M|R|Saint Charles Lwanga and Companions
06-05|M|R|Saint Boniface
06-06|O|W|Saint Norbert
06-09|O|W|Saint Ephrem
06-11|M|R|Saint Barnabas, Apostle
06-13|M|W|Saint Anthony of Padua
06-19|O|W|Saint Romuald
06-21|M|W|Saint Aloysius Gonzaga
06-22|O|W|Saint Paulinus of Nola
06-22|O|R|Saints John Fisher and Thomas More
06-24|S|W|The Nativity of Saint John the Baptist
06-27|O|W|Saint Cyril of Alexandria
06-28|M|R|Saint Irenaeus
06-29|S|R|Saints Peter and Paul, Apostles
06-30|O|R|First Martyrs of the Holy Roman Church
07-01|O|W|Saint Junípero Serra
07-03|F|R|Saint Thomas, Apostle
07-05|O|W|Saint Anthony Zaccaria
07-05|O|W|Saint Elizabeth of Portugal
07-06|O|R|Saint Maria Goretti
07-09|O|R|Saint Augustine Zhao Rong and Companions
07-11|M|W|Saint Benedict
07-13|O|W|Saint Henry
07-14|M|W|Saint Kateri Tekakwitha
07-15|M|W|Saint Bonaventure
07-16|O|W|Our Lady of Mount Carmel
07-18|O|W|Saint Camillus de Lellis
07-20|O|R|Saint Apollinaris
07-21|O|W|Saint Lawrence of Brindisi
07-22|F|W|Saint Mary Magdalene
07-23|O|W|Saint Bridget
07-24|O|W|Saint Sharbel Makhlūf
07-25|F|R|Saint James, Apostle
07-26|M|W|Saints Joachim and Anne
07-29|M|W|Saints Martha, Mary and Lazarus
07-30|O|W|Saint Peter Chrysologus
07-31|M|W|Saint Ignatius of Loyola
08-01|M|W|Saint Alphonsus Liguori
08-02|O|W|Saint Eusebius of Vercelli
08-02|O|W|Saint Peter Julian Eymard
08-04|M|W|Saint John Vianney
08-05|O|W|Dedication of the Basilica of Saint Mary Major
08-06|F|W|The Transfiguration of the Lord
08-07|O|R|Saint Sixtus II and Companions
08-07|O|W|Saint Cajetan
08-08|M|W|Saint Dominic
08-09|O|R|Saint Teresa Benedicta of the Cross
08-10|F|R|Saint Lawrence, Deacon and Martyr
08-11|M|W|Saint Clare
08-12|O|W|Saint Jane Frances de Chantal
08-13|O|R|Saints Pontian and Hippolytus
08-14|M|R|Saint Maximilian Kolbe
08-15|S|W|The Assumption of the Blessed Virgin Mary
08-16|O|W|Saint Stephen of Hungary
08-19|O|W|Saint John Eudes
08-20|M|W|Saint Bernard
08-21|M|W|Saint Pius X
08-22|M|W|The Queenship of the Blessed Virgin Mary
08-23|O|W|Saint Rose of Lima
08-24|F|R|Saint Bartholomew, Apostle
08-25|O|W|Saint Louis
08-25|O|W|Saint Joseph Calasanz
08-27|M|W|Saint Monica
08-28|M|W|Saint Augustine
08-29|M|R|The Passion of Saint John the Baptist
09-03|M|W|Saint Gregory the Great
09-05|O|W|Saint Teresa of Calcutta
09-08|F|W|The Nativity of the Blessed Virgin Mary
09-09|M|W|Saint Peter Claver
09-12|O|W|The Most Holy Name of Mary
09-13|M|W|Saint John Chrysostom
09-14|F|R|The Exaltation of the Holy Cross
09-15|M|W|Our Lady of Sorrows
09-16|M|R|Saints Cornelius and Cyprian
09-17|O|W|Saint Robert Bellarmine
09-17|O|W|Saint Hildegard of Bingen
09-19|O|R|Saint Januarius
09-20|M|R|Saints Andrew Kim Tae-gŏn, Paul Chŏng Ha-sang and Companions
09-21|F|R|Saint Matthew, Apostle and Evangelist
09-23|M|W|Saint Pius of Pietrelcina
09-26|O|R|Saints Cosmas and Damian
09-27|M|W|Saint Vincent de Paul
09-28|O|R|Saint Wenceslaus
09-28|O|R|Saint Lawrence Ruiz and Companions
09-29|F|W|Saints Michael, Gabriel and Raphael, Archangels
09-30|M|W|Saint Jerome
10-01|M|W|Saint Thérèse of the Child Jesus
10-02|M|W|The Holy Guardian Angels
10-04|M|W|Saint Francis of Assisi
10-05|O|W|Saint Faustina Kowalska
10-05|O|W|Blessed Francis Xavier Seelos
10-06|O|W|Saint Bruno
10-06|O|W|Blessed Marie Rose Durocher
10-07|M|W|Our Lady of the Rosary
10-09|O|R|Saint Denis and Companions
10-09|O|W|Saint John Leonardi
10-09|O|W|Saint John Henry Newman
10-11|O|W|Saint John XXIII
10-14|O|R|Saint Callistus I
10-15|M|W|Saint Teresa of Jesus
10-16|O|W|Saint Hedwig
10-16|O|W|Saint Margaret Mary Alacoque
10-17|M|R|Saint Ignatius of Antioch
10-18|F|R|Saint Luke, Evangelist
10-19|M|R|Saints John de Brébeuf, Isaac Jogues and Companions
10-20|O|W|Saint Paul of the Cross
10-22|O|W|Saint John Paul II
10-23|O|W|Saint John of Capistrano
10-24|O|W|Saint Anthony Mary Claret
10-28|F|R|Saints Simon and Jude, Apostles
11-01|S|W|All Saints
11-03|O|W|Saint Martin de Porres
11-04|M|W|Saint Charles Borromeo
11-09|F|W|Dedication of the Lateran Basilica
11-10|M|W|Saint Leo the Great
11-11|M|W|Saint Martin of Tours
11-12|M|R|Saint Josaphat
11-13|M|W|Saint Frances Xavier Cabrini
11-15|O|W|Saint Albert the Great
11-16|O|W|Saint Margaret of Scotland
11-16|O|W|Saint Gertrude
11-17|M|W|Saint Elizabeth of Hungary
11-18|O|W|Dedication of the Basilicas of Saints Peter and Paul
11-18|O|W|Saint Rose Philippine Duchesne
11-21|M|W|The Presentation of the Blessed Virgin Mary
11-22|M|R|Saint Cecilia
11-23|O|R|Saint Clement I
11-23|O|W|Saint Columban
11-23|O|R|Blessed Miguel Agustín Pro
11-24|M|R|Saint Andrew Dũng-Lạc and Companions
11-25|O|R|Saint Catherine of Alexandria
11-30|F|R|Saint Andrew, Apostle
12-03|M|W|Saint Francis Xavier
12-04|O|W|Saint John Damascene
12-06|O|W|Saint Nicholas
12-07|M|W|Saint Ambrose
12-08|S|W|The Immaculate Conception
12-09|O|W|Saint Juan Diego Cuauhtlatoatzin
12-10|O|W|Our Lady of Loreto
12-11|O|W|Saint Damasus I
12-12|F|W|Our Lady of Guadalupe
12-13|M|R|Saint Lucy
12-14|M|W|Saint John of the Cross
12-21|O|W|Saint Peter Canisius
12-23|O|W|Saint John of Kanty
12-25|S|W|Christmas — The Nativity of the Lord
12-26|F|R|Saint Stephen, the First Martyr
12-27|F|W|Saint John, Apostle and Evangelist
12-28|F|R|The Holy Innocents
12-29|O|R|Saint Thomas Becket
12-31|O|W|Saint Sylvester I
`.trim();
const rank = {S:'Solemnity', F:'Feast', M:'Memorial', O:'Optional Memorial'};
const color = {W:'White', R:'Red'};
export const fixedCalendar = records.split('\n').map(line => {
  const [monthDay,r,c,name] = line.split('|');
  if (!rank[r] || !color[c] || !name) throw new Error(`Invalid fixed celebration: ${line}`);
  return {monthDay,rank:rank[r],color:color[c],name};
});
