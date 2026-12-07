import { bindProgressTransfer } from "./app/progressTransfer";
import { TESTS } from "./app/registry";
import { startRouter } from "./app/router";
import "./styles/base.css";
import "./styles/training.css";
import { bindStorageNotice } from "./app/storage";

bindStorageNotice(document.getElementById("app")!);
startRouter(document.getElementById("app")!, TESTS);
bindProgressTransfer(document.querySelector(".site-footer")!, TESTS);
