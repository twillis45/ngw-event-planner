// THE CODE TABLES IN src/lib, IN ONE PLACE (12/24/2026). Place and airport tables are
// codes (IATA, ZIP, city rows), not copy a host reads, so the two sweeps that read
// src/lib's strings skip them: libCopyHasNoShouting (shouted words) and
// theHostNeverReadsRunOfShow ("ROS" is Rostov's airport code, not the production word).
// Add a table here and both sweeps follow; never exclude by a "GENERATED" marker.
export const CODE_TABLE_REASON = 'Place and airport tables are codes, not copy';
export const CODE_TABLE_FILES = ['usCities', 'usCitiesFull', 'dotAirfareRates', 'airportsWorld'];
export const isCodeTable = (relPath) => CODE_TABLE_FILES.includes(String(relPath).split('/').pop().replace(/\.js$/, ''));
