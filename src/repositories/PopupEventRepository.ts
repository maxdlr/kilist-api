import PopupEventEntity from "@/entities/PopupEventEntity";
import { AppDataSource } from "@/services/database/datasource";

const PopupEventRepository = AppDataSource.getRepository(PopupEventEntity);

export default PopupEventRepository;
