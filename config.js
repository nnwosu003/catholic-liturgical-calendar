// Latin Church, United States national calendar. Change these values and rebuild.
export const config = Object.freeze({
  // US Epiphany: Sunday between January 2 and 8, inclusive.
  epiphanyOnSunday: true,
  // Most US provinces, including Texas, transfer Ascension to Easter Sunday + 42.
  // Confirm with your diocese. Set false for a Thursday observance.
  ascensionOnSunday: true,
  // US Corpus Christi is the Sunday after Trinity Sunday.
  corpusChristiOnSunday: true,
  // Besides Sundays, these dates are obligatory when observed under US law.
  holyDays: Object.freeze(['01-01', '08-15', '11-01', '12-08', '12-25']),
  ascensionObligatory: true, // Thursday only; Sunday is already obligatory.
  // US canon 1246 complementary norm: Saturday/Monday abrogation.
  abrogatedSaturdayMonday: Object.freeze(['01-01', '08-15', '11-01']),
  // Holy See clarification (Jan 23, 2025): obligation does NOT follow a transfer.
  immaculateConceptionTransferObligation: false,
  // Ash Wednesday and Good Friday; Fridays of Lent unless a solemnity.
  fastAshWednesday: true,
  fastGoodFriday: true,
  abstainLentenFridays: true,
  solemnityExemptsFriday: true,
  // Rose is permitted on Gaudete/Laetare Sundays; violet is the other option.
  useRoseOnRejoicingSundays: true,
  // When several optional memorials coexist, display the first listed one.
  // During Lent, Dec 17–24 and Christmas octave, keep the seasonal weekday.
  showOptionalMemorials: true,
  // Used as documentation/ICS calendar name, not as an automatic location detector.
  calendarName: 'Catholic Liturgical Calendar — US',
  // Five civil years beginning with the local build year, unless --year is supplied.
  yearsToGenerate: 5
});
