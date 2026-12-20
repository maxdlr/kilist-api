import PopupItemEntity from "@/entities/PopupItemEntity";
import { AppDataSource } from "@/services/database/datasource";

const PopupItemRepository = AppDataSource.getRepository(PopupItemEntity);

export default PopupItemRepository;
