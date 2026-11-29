import express from "express";
import { addCategory, getAllCategory, getCategoryById, updateCategory, deleteCategory } from "../controller/category.controller.js";
import isAuthenticated from "../middleware/authmiddleware.js";
import isAdmin from "../middleware/adminMiddleware.js";

const categoryRouter = express.Router();
categoryRouter.get("/get-all", getAllCategory);
categoryRouter.get("/get-single/:id", getCategoryById);
categoryRouter.post("/create", isAuthenticated, isAdmin, addCategory);
categoryRouter.put("/update/:id", isAuthenticated, isAdmin, updateCategory);
categoryRouter.delete("/delete/:id", isAuthenticated, isAdmin, deleteCategory);
export default categoryRouter;
