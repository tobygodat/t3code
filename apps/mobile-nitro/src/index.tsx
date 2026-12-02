import "./platform/timers";
import "./platform/structured-clone";
import "./platform/form-data";
// Before anything that loads GT, which captures Hermes's Intl constructors.
import "../../mobile/src/i18n/intl-polyfills";
import "./platform/websocket";
import { registerApp } from "nitro-ui-renderer";
import { App } from "./App";

registerApp(App);
