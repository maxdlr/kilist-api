import SpecialListItemEntity from "@/entities/SpecialListItemEntity";
import { AppDataSource } from "@/services/database/datasource";

const SpecialListItemRepository = AppDataSource.getRepository(SpecialListItemEntity);

export default SpecialListItemRepository;
