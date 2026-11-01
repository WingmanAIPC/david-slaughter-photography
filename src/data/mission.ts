export type MissionPlace = {
  key: string;
  place: string;
  body: string;
  /** photo id prefixes for this place; the first six show on the About page until David picks his own */
  photos: string[];
};

export const MISSION_DEFAULT_COUNT = 6;

export const missionPlaces: MissionPlace[] = [
  {
    key: "guatemala",
    place: "Guatemala",
    body: "Captured moments with middle and high schoolers working community service projects — side by side with neighbors to improve quality of life and build skills for a brighter future.",
    photos: [
      "56fb8ee6", "9191783f", "2188e920", "d3d04a5b", "97001de9", "147802d5", "aaaa282f", "f6835dc9",
      "40642161", "a716fdd7", "804628c2", "5cf645cc",
    ],
  },
  {
    key: "nicaragua",
    place: "Nicaragua",
    body: "Told the story of working alongside partners building water systems, schools and relationships with the Nicaraguan people.",
    photos: [
      "b7bcfb1f", "3934e169", "1876f908", "37bcb57b", "23365925", "50b5782f", "bb0d3716", "8d6e8cad",
      "fc7be673", "cc237263", "f22360f3", "dabde5df", "7268d8ea", "93a236f5", "f1f04830", "e01973c4",
      "a0faa747", "14bcfef9", "e0f58cb4", "81b5f04e", "49a40520", "2e46e902", "a9ee25a0", "76228ac3",
    ],
  },
  {
    key: "new-orleans",
    place: "New Orleans",
    body: "Volunteers, friends and community transforming lives through relationships and hard work — including rebuilding family photos lost to Hurricane Katrina.",
    photos: [
      "21eb3926", "380bb1d1", "3301ecbe", "e8588454", "6b632a6e", "9f9883b2", "a0e1d818", "fce72a80",
      "4fe28c30", "3eb8ad0c", "6814a610", "ba76af11", "9370e472", "fa3b28cd", "2e1334ad", "b4103831",
      "1b7563f5", "16cab356", "e162b95a", "9f7a06e3", "1e43831d", "af656885", "6e81f673", "33b55a73",
      "6d60cee8", "f1472e2e", "451cd8b3", "58a048d9", "24cd488d", "eda772f0", "ad2cee81", "c9bf8cb7",
      "a09bc106", "2b4f0619", "4c83896f",
    ],
  },
  {
    key: "puerto-rico",
    place: "Puerto Rico",
    body: "Volunteers rebuilding homes and supporting communities after devastating hurricanes, bringing hope to families whose lives were forever changed.",
    photos: [
      "5e7189f3", "3b475a92", "6c8c64c9", "3d11b40e", "d362e19d", "684b5ad1", "32775386", "8d7da754",
      "27162ffa", "cdabcf81", "013b5ebc", "23618276", "f380093c", "0a7c13f8", "b5097b65", "212ad392",
      "f123595a", "7f13861d", "fe50d4db", "72a059fb", "68a686d0", "a2d97a8d", "525d99bc", "15ce9b1a",
      "4e45f9a8", "7726523a", "71279c9d", "adc76c67", "471dc3ec",
    ],
  },
  {
    key: "step-forward",
    place: "Step Forward",
    body: "Ten years documenting men and women in addiction recovery at City Gospel Mission as they train for and run the Flying Pig Marathon and Queen Bee Half.",
    photos: [
      "1bf2fd0d", "2f59d859", "1b1d4bc3",
    ],
  },
];
