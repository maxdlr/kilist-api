import SpecialListEntity from "@/entities/SpecialListEntity";
import { AppDataSource } from "@/services/database/datasource";

const SpecialListRepository = AppDataSource.getRepository(SpecialListEntity);

export default SpecialListRepository;
