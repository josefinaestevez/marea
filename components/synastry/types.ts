import type { BirthDateRangeError } from "@/lib/birth-date";
import type { BirthData, BirthPlaceError, TransitInputField } from "@/types";

/** One of the two people compared: their details, and the name the page calls them by. */
export interface SynastryPerson {
  name: string;
  birthData: BirthData;
  /** The saved person these details came from, if any. */
  profileId?: string;
  /** Whether these are the reader's own saved details. */
  isSelf: boolean;
}

/** Why the server turned a person's details down: the field to fix (none if the check itself failed). */
export interface Rejection {
  field?: TransitInputField;
  birthDateError?: BirthDateRangeError;
  birthPlaceError?: BirthPlaceError;
}
