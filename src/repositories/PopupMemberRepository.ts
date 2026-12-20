import PopupMemberEntity from "@/entities/PopupMemberEntity";
import { AppDataSource } from "@/services/database/datasource";

const PopupMemberRepository = AppDataSource.getRepository(PopupMemberEntity);

export default PopupMemberRepository;
