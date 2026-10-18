// Photo id prefixes used in the brochure PDF. Shared with next.config.ts so these
// files are bundled into the server functions that render the brochure.
export const BROCHURE_COVER = "8a443324";
export const BROCHURE_PORTRAIT = "090eba58";
export const BROCHURE_STRIP = ["7432853a", "37020316", "25c077a5", "15a87744"];
export const BROCHURE_CATEGORY_COVERS = ["8a443324", "7432853a", "25c077a5", "37020316", "15a87744", "9b62d703"];

export const BROCHURE_IMAGE_IDS = [...new Set([BROCHURE_COVER, BROCHURE_PORTRAIT, ...BROCHURE_STRIP, ...BROCHURE_CATEGORY_COVERS])];
