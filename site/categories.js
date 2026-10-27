// 2026-10-09: Sri Lanka added to Islands; its India boundary is maritime.
// https://www.un.org/Depts/los/LEGISLATIONANDTREATIES/PDFFILES/TREATIES/LKA-IND1974BW.PDF
// Category membership is a reviewed snapshot of the existing country metadata source.
// Source: https://github.com/mledoze/countries (ODbL), retrieved 2026-10-07.
// Source SHA-256: 913e5d716f9dc6b59881ee23488d47f5fda52070d1a34cac5fa327c9e61d8f7c
// Cyprus is excluded from Islands because it borders the UK's sovereign base areas:
// https://commonslibrary.parliament.uk/research-briefings/cbp-10540/
(function(root){
 'use strict';
 const categories=[
  {
    "id": "islands",
    "name": "Islands",
    "description": "Countries and states with no land border with another country.",
    "countryIds": [
      "ATG",
      "AUS",
      "BHR",
      "BHS",
      "BRB",
      "COK",
      "COM",
      "CPV",
      "CUB",
      "DMA",
      "FJI",
      "FSM",
      "GRD",
      "ISL",
      "JAM",
      "JPN",
      "KIR",
      "KNA",
      "LCA",
      "LKA",
      "MDG",
      "MDV",
      "MHL",
      "MLT",
      "MUS",
      "NIU",
      "NRU",
      "NZL",
      "PHL",
      "PLW",
      "SGP",
      "SLB",
      "STP",
      "SYC",
      "TON",
      "TTO",
      "TUV",
      "TWN",
      "VCT",
      "VUT",
      "WSM"
    ]
  },
  {
    "id": "landlocked",
    "name": "Landlocked",
    "description": "Countries and states without a coastline on the open sea.",
    "countryIds": [
      "AFG",
      "AND",
      "ARM",
      "AUT",
      "AZE",
      "BDI",
      "BFA",
      "BLR",
      "BOL",
      "BTN",
      "BWA",
      "CAF",
      "CHE",
      "CZE",
      "ETH",
      "HUN",
      "KAZ",
      "KGZ",
      "UNK",
      "LAO",
      "LIE",
      "LSO",
      "LUX",
      "MDA",
      "MKD",
      "MLI",
      "MNG",
      "MWI",
      "NER",
      "NPL",
      "PRY",
      "RWA",
      "SMR",
      "SRB",
      "SSD",
      "SVK",
      "SWZ",
      "TCD",
      "TJK",
      "TKM",
      "UGA",
      "UZB",
      "VAT",
      "ZMB",
      "ZWE"
    ]
  }
];
 if(typeof module==='object'&&module.exports)module.exports=categories;
 else root.CountryCategories=categories;
})(typeof globalThis==='object'?globalThis:this);
