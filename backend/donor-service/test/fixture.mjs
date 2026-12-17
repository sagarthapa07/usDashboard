const usAddress = (city, state) =>
  `<RecipientUSAddress><AddressLine1Txt>1 MAIN ST</AddressLine1Txt><CityNm>${city}</CityNm><StateAbbreviationCd>${state}</StateAbbreviationCd><ZIPCd>00000</ZIPCd></RecipientUSAddress>`;
export const org = (name, amount, city = 'BOSTON', state = 'MA', purpose = 'GENERAL') =>
  `<RecipientBusinessName><BusinessNameLine1Txt>${name}</BusinessNameLine1Txt></RecipientBusinessName>${usAddress(city, state)}<GrantOrContributionPurposeTxt>${purpose}</GrantOrContributionPurposeTxt><Amt>${amount}</Amt>`;
export const person = (name, amount) =>
  `<RecipientPersonNm>${name}</RecipientPersonNm>${usAddress('BOSTON', 'MA')}<GrantOrContributionPurposeTxt>SCHOLARSHIP</GrantOrContributionPurposeTxt><Amt>${amount}</Amt>`;

const PAID = [
  org('HARBOR YOUTH ALLIANCE INC', 1000, 'BOSTON', 'MA', 'AFTER-SCHOOL PROGRAM'),
  person('JANE DOE', 200),
  person('CEDAR LEARNING CENTER', 300),
  org('SEE ATTACHED SCHEDULE', 5000),
  `<RecipientBusinessName><BusinessNameLine1Txt>TORONTO ARTS</BusinessNameLine1Txt></RecipientBusinessName><RecipientForeignAddress><CityNm>TORONTO</CityNm><CountryCd>CA</CountryCd></RecipientForeignAddress><Amt>400</Amt>`,
];

export function filingXml({ year = 2024, submitted = '2025-05-01T00:00:00Z', paid = PAID, future = [org('HARBOR YOUTH ALLIANCE INC', 9000)], total = 6900 } = {}) {
  return `<?xml version="1.0"?><Return xmlns="http://www.irs.gov/efile"><ReturnHeader><ReturnTs>${submitted}</ReturnTs>
<TaxPeriodEndDt>${year}-12-31</TaxPeriodEndDt><ReturnTypeCd>990PF</ReturnTypeCd><Filer><EIN>123456789</EIN>
<BusinessName><BusinessNameLine1Txt>TEST FOUNDATION</BusinessNameLine1Txt><BusinessNameLine2Txt>C/O SOMEONE</BusinessNameLine2Txt></BusinessName>
<USAddress><CityNm>BOSTON</CityNm><StateAbbreviationCd>MA</StateAbbreviationCd></USAddress></Filer><TaxYr>${year}</TaxYr></ReturnHeader>
<ReturnData><IRS990PF documentId="x"><FMVAssetsEOYAmt>50000</FMVAssetsEOYAmt><WebsiteAddressTxt>WWW</WebsiteAddressTxt>
<SupplementaryInformationGrp><ApplicationSubmissionInfoGrp><FormAndInfoAndMaterialsTxt>LETTER</FormAndInfoAndMaterialsTxt><SubmissionDeadlinesTxt>NONE</SubmissionDeadlinesTxt>
<RestrictionsOnAwardsTxt>ARTS &amp; EDUCATION ONLY</RestrictionsOnAwardsTxt></ApplicationSubmissionInfoGrp>
${paid.map((g) => `<GrantOrContributionPdDurYrGrp>${g}</GrantOrContributionPdDurYrGrp>`).join('')}
<TotalGrantOrContriPdDurYrAmt>${total}</TotalGrantOrContriPdDurYrAmt>
${future.map((g) => `<GrantOrContriApprvForFutGrp>${g}</GrantOrContriApprvForFutGrp>`).join('')}
<TotalGrantOrContriApprvFutAmt>9000</TotalGrantOrContriApprvFutAmt></SupplementaryInformationGrp></IRS990PF></ReturnData></Return>`.replace('WWW<', 'test.org<');
}
