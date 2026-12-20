import SpecialListMemberEntity from "@/entities/SpecialListMemberEntity";
import { AppDataSource } from "@/services/database/datasource";

const SpecialListMemberRepository = AppDataSource.getRepository(SpecialListMemberEntity);

export default SpecialListMemberRepository;
