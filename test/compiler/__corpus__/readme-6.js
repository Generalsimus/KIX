import { _$c } from "kix";
/// <reference types="kix/svg" />
import Logo from "./logo.svg";

kix(document.body, _$c(Logo, {"width": "48"})); // props override the attributes of the <svg>
