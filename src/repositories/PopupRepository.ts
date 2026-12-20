import PopupEntity from "@/entities/PopupEntity";
import { AppDataSource } from "@/services/database/datasource";

const PopupRepository = AppDataSource.getRepository(PopupEntity);

export default PopupRepository;
