import SpecialListPaymentEntity from "@/entities/SpecialListPaymentEntity";
import { AppDataSource } from "@/services/database/datasource";

const SpecialListPaymentRepository = AppDataSource.getRepository(SpecialListPaymentEntity);

export default SpecialListPaymentRepository;
