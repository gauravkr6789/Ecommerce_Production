import express from "express";
import { downloadInvoice } from "../utils/invoice/invoiceGererator.js";
import isAuthenticated from "../middleware/authmiddleware.js";

const invoiceRouter = express.Router();
invoiceRouter.get("/:id", isAuthenticated, downloadInvoice);
export default invoiceRouter;
