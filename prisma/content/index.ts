import { module01Content } from "./module-01";
import { module02Content } from "./module-02";
import { module03Content } from "./module-03";
import { module04Content } from "./module-04";
import { module05Content } from "./module-05";
import { module06Content } from "./module-06";
import { module07Content } from "./module-07";
import { module08Content } from "./module-08";
import { module09Content } from "./module-09";
import { module10Content } from "./module-10";
import { module11Content } from "./module-11";
import { module12Content } from "./module-12";

// Full lecture theory keyed by lesson title.
export const lectureContent: Record<string, string> = {
  ...module01Content,
  ...module02Content,
  ...module03Content,
  ...module04Content,
  ...module05Content,
  ...module06Content,
  ...module07Content,
  ...module08Content,
  ...module09Content,
  ...module10Content,
  ...module11Content,
  ...module12Content,
};
