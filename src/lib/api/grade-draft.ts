import type { HeardFromField, PlaceSearchSettings } from "./places";
import { gradeCopy } from "./places";

export type GradeCopy = { [Key in keyof typeof gradeCopy]: string };

export type SelectedPlace = {
  placeId: string;
  selection: string;
  name: string;
  address: string;
  website: string;
  websiteOptional: boolean;
};

export type GradeDraft = {
  stamp: string;
  categories: readonly string[];
  states: readonly string[];
  defaultState: string;
  bot: { siteKey: string; action: string } | null;
  addressSearch: boolean;
  search: PlaceSearchSettings;
  copy: GradeCopy;
  place: SelectedPlace | null;
  name: string;
  website: string;
  /** Engine's exact category, when it is one of `categories`. */
  category: string;
  /** Shown under the category title only when `category` is empty. */
  suggestions: readonly string[];
  notice: string | null;
  heardFrom: HeardFromField | null;
};

export type ScanIntro = {
  title: string;
  lead: string;
  stepsTitle: string;
  steps: readonly string[];
};

export type GradePage = {
  draft: GradeDraft | null;
  unavailable: string;
  intro: ScanIntro;
};
