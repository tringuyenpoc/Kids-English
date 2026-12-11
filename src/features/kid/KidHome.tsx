import { Placeholder } from '../../components/Placeholder';
import { stagesFor } from '../../lib/content';

export function KidHome() {
  return (
    <Placeholder
      title="Bản đồ chặng"
      note={`Sẽ làm ở Giai đoạn 6. Đã nạp ${stagesFor('be').length} chặng nhánh Bé và ${stagesFor('teen').length} chủ đề nhánh Teen.`}
    />
  );
}
