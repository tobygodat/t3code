import "./platform/timers";
import "./platform/structured-clone";
import "./platform/form-data";
// Before anything that loads GT, which captures Hermes's Intl constructors.
import "../../mobile/src/i18n/intl-polyfills";
import "./platform/websocket";
import { registerApp } from "nitro-ui-renderer";
import { installThreadOutboxDelivery } from "../../mobile/src/state/threadOutboxDelivery";
import { App } from "./App";

// Sends queued messages whenever their environment is connected, as apps/mobile does.
installThreadOutboxDelivery();
registerApp(App);
