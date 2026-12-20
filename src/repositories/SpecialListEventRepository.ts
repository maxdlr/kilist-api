import SpecialListEventEntity from "@/entities/SpecialListEventEntity";
import { AppDataSource } from "@/services/database/datasource";

const SpecialListEventRepository = AppDataSource.getRepository(SpecialListEventEntity);

export default SpecialListEventRepository;
