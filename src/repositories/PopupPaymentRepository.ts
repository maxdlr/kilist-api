import PopupPaymentEntity from "@/entities/PopupPaymentEntity";
import { AppDataSource } from "@/services/database/datasource";

const PopupPaymentRepository = AppDataSource.getRepository(PopupPaymentEntity);

export default PopupPaymentRepository;
