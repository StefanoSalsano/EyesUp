import { Test, TestingModule } from '@nestjs/testing';
import { ItemsService } from './items.service';
import { PrismaService } from '@eyesup/db';
import { ConfigModule } from '@nestjs/config';
import { CreateItemDto } from './dto/create-item.dto';
import { EyeScope } from '@eyesup/contracts';
import { ItemsPersistenceService } from './items-persistence.service';
import { ItemsTreeService } from './items-tree.service';
import { ItemsReorderService } from './items-reorder.service';
import { ItemsVersioningService } from './items-versioning.service';

describe('ItemsService', () => {
  let service: ItemsService;
  let prisma: PrismaService;
  let TEST_TEMPLATE_ID: number;

  beforeAll(async () => {
    const module: TestingModule = await Test.createTestingModule({
      imports: [ConfigModule.forRoot({ isGlobal: true })],
      providers: [
        ItemsService,
        PrismaService,
        ItemsPersistenceService,
        ItemsTreeService,
        ItemsReorderService,
        ItemsVersioningService,
      ],
    }).compile();

    service = module.get<ItemsService>(ItemsService);
    prisma = module.get<PrismaService>(PrismaService);

    // Create a real TemplateVersion to satisfy FK constraints
    const tv = await prisma.prisma.templateVersion.create({
      data: { name: `TEST_TEMPLATE_${Date.now()}` },
    });
    TEST_TEMPLATE_ID = tv.id;
  });

  // Clean up before running tests to ensure a clean state
  beforeEach(async () => {
    try {
      // Use itemDef instead of item, assuming the relation is itemDef based on schema
      await prisma.prisma.valueDef.deleteMany({
        where: { itemDef: { templateVersionId: TEST_TEMPLATE_ID } },
      });
      await prisma.prisma.itemDef.deleteMany({ where: { templateVersionId: TEST_TEMPLATE_ID } });
    } catch (e) {
      console.warn('Cleanup warning', e);
    }
  });

  afterAll(async () => {
    try {
      if (TEST_TEMPLATE_ID) {
        await prisma.prisma.valueDef.deleteMany({
          where: { itemDef: { templateVersionId: TEST_TEMPLATE_ID } },
        });
        await prisma.prisma.itemDef.deleteMany({ where: { templateVersionId: TEST_TEMPLATE_ID } });
        await prisma.prisma.templateVersion.delete({ where: { id: TEST_TEMPLATE_ID } });
      }
    } catch (e) {
      console.error(e);
    }
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('CRUD Basic Items', () => {
    it('should create, update and delete a simple TEXT item', async () => {
      // Create
      const dto: CreateItemDto = {
        templateVersionId: TEST_TEMPLATE_ID,
        label: 'Test Text Item',
        type: 'text',
        seq: 1,
        values: [{ label: 'Value 1', type: 'text', seq: 1 }],
      };

      const created = await service.create(dto);
      expect(created).toBeDefined();
      expect(created.id).toBeDefined();
      expect(created.label).toBe(dto.label);
      expect(created.type).toBe('text');
      expect(created.values).toHaveLength(1);
      expect(created.values[0].label).toBe('Value 1');

      // Update
      const updated = await service.update(created.id, {
        label: 'Updated Label',
        values: [{ label: 'Updated Value', type: 'text', seq: 1 }],
      });
      expect(updated.label).toBe('Updated Label');
      expect(updated.values[0].label).toBe('Updated Value');

      // Delete
      const deleted = await service.remove(created.id);
      expect(deleted.id).toBe(created.id);

      // Verify gone
      await expect(service.findOne(created.id)).rejects.toThrow();
    });

    it('should create a PICKER item with multiple values', async () => {
      const dto: CreateItemDto = {
        templateVersionId: TEST_TEMPLATE_ID,
        label: 'Picker Item',
        type: 'picker',
        seq: 2,
        values: [
          { label: 'Option A', type: 'picker', seq: 1 },
          { label: 'Option B', type: 'picker', seq: 2 },
        ],
      };

      const created = await service.create(dto);
      expect(created.type).toBe('picker');
      expect(created.values).toHaveLength(2);

      // Check order
      const sortedValues = created.values.sort((a, b) => a.seq - b.seq);
      expect(sortedValues[0].label).toBe('Option A');
      expect(sortedValues[1].label).toBe('Option B');
    });
  });

  describe('Father Items (Container)', () => {
    it('should create a FATHER item with nested children', async () => {
      // Father item structure:
      // Father
      //  -> Child 1 (Input)
      //  -> Child 2 (Text)

      const dto: CreateItemDto = {
        templateVersionId: TEST_TEMPLATE_ID,
        label: 'Father Container',
        type: 'father',
        seq: 1,
        values: [],
        children: [
          {
            templateVersionId: TEST_TEMPLATE_ID,
            label: 'Child Input',
            type: 'input',
            seq: 1,
            eyeScope: EyeScope.single,
            values: [{ label: 'Input Val', type: 'input' }],
          },
          {
            templateVersionId: TEST_TEMPLATE_ID,
            label: 'Child Text',
            type: 'text',
            seq: 2,
            eyeScope: EyeScope.double,
            values: [{ label: 'Text Val', type: 'text' }],
          },
        ],
      };

      const created = await service.create(dto);
      expect(created.type).toBe('father');
      expect(created.children).toHaveLength(2);

      const child1 = created.children.find((c) => c.label === 'Child Input');
      const child2 = created.children.find((c) => c.label === 'Child Text');

      expect(child1).toBeDefined();
      expect(child1?.type).toBe('input');
      expect(child1?.eyeScope).toBe(EyeScope.single);
      expect(child1?.parentId).toBe(created.id); // Check nesting
      expect(child1?.values).toHaveLength(1);

      expect(child2).toBeDefined();
      expect(child2?.type).toBe('text');
      expect(child2?.eyeScope).toBe(EyeScope.double);
      expect(child2?.parentId).toBe(created.id);
    });

    it('should fail creating FATHER with values', async () => {
      const dto: CreateItemDto = {
        templateVersionId: TEST_TEMPLATE_ID,
        label: 'Bad Father',
        type: 'father',
        seq: 1,
        values: [{ label: 'Forbidden', type: 'text' }],
      };
      await expect(service.create(dto)).rejects.toThrow();
    });

    it('should fail creating NON-FATHER without values', async () => {
      const dto: CreateItemDto = {
        templateVersionId: TEST_TEMPLATE_ID,
        label: 'Bad Text',
        type: 'text',
        seq: 1,
        values: [],
      };
      await expect(service.create(dto)).rejects.toThrow();
    });

    it('should update a FATHER item by replacing children', async () => {
      // 1. Create Father with 1 child
      const created = await service.create({
        templateVersionId: TEST_TEMPLATE_ID,
        label: 'Father To Update',
        type: 'father',
        // description: 'Initial Desc',
        children: [
          {
            label: 'Old Child',
            type: 'text',
            templateVersionId: TEST_TEMPLATE_ID,
            values: [{ label: 'v', type: 'text' }],
          },
        ],
      });

      // 2. Update: Change label and Replace children
      const updated = await service.update(created.id, {
        label: 'Father Updated',
        children: [
          {
            label: 'New Child A',
            type: 'input',
            templateVersionId: TEST_TEMPLATE_ID,
            values: [{ label: 'vA', type: 'input' }],
          },
          {
            label: 'New Child B',
            type: 'picker',
            templateVersionId: TEST_TEMPLATE_ID,
            values: [{ label: 'vB', type: 'picker' }],
          },
        ],
      });

      expect(updated.label).toBe('Father Updated');
      expect(updated.children).toHaveLength(2);
      expect(updated.children.map((c) => c.label)).toEqual(
        expect.arrayContaining(['New Child A', 'New Child B']),
      );

      // Verify old child is gone
      const oldChildParams = { where: { label: 'Old Child', parentId: created.id } };
      const oldChildCount = await prisma.prisma.itemDef.count(oldChildParams);
      expect(oldChildCount).toBe(0);
    });
  });

  describe('Reorder Functionality', () => {
    it('should reorder items correctly', async () => {
      // Create 3 items
      const i1 = await service.create({
        templateVersionId: TEST_TEMPLATE_ID,
        label: 'I1',
        type: 'text',
        values: [{ label: 'v', type: 'text' }],
        seq: 10,
      });
      const i2 = await service.create({
        templateVersionId: TEST_TEMPLATE_ID,
        label: 'I2',
        type: 'text',
        values: [{ label: 'v', type: 'text' }],
        seq: 20,
      });
      const i3 = await service.create({
        templateVersionId: TEST_TEMPLATE_ID,
        label: 'I3',
        type: 'text',
        values: [{ label: 'v', type: 'text' }],
        seq: 30,
      });

      // Expect initial order
      expect(i1.seq).toBe(10);
      expect(i2.seq).toBe(20);
      expect(i3.seq).toBe(30);

      // Reorder: 3, 1, 2
      // The service `reorder` method takes an array of IDs and assigns seq = index (0, 1, 2...)
      const newOrderIds = [i3.id, i1.id, i2.id];
      await service.reorder(newOrderIds);

      // Fetch fresh
      const r1 = await service.findOne(i1.id);
      const r2 = await service.findOne(i2.id);
      const r3 = await service.findOne(i3.id);

      expect(r3.seq).toBe(0);
      expect(r1.seq).toBe(1);
      expect(r2.seq).toBe(2);
    });
  });

  describe('Additional Functionality', () => {
    it('should find all items with pagination', async () => {
      await service.create({
        templateVersionId: TEST_TEMPLATE_ID,
        label: 'FindMe',
        type: 'text',
        values: [{ label: 'v', type: 'text' }],
      });

      const result = await service.findAll({ page: 1, limit: 10 });
      expect(result.data).toBeDefined();
      expect(result.meta).toBeDefined();
      expect(result.data.length).toBeGreaterThanOrEqual(1);
    });

    it('should get the item tree', async () => {
      await service.create({
        templateVersionId: TEST_TEMPLATE_ID,
        label: 'TreeItem',
        type: 'text',
        values: [{ label: 'v', type: 'text' }],
      });

      const tree = await service.getTree(TEST_TEMPLATE_ID, {});
      expect(tree.items).toBeDefined();
      expect(tree.items.length).toBeGreaterThanOrEqual(1);
    });
  });

  describe('Versioning & Forking', () => {
    it('should fork the template when modifying a used version', async () => {
      // Create a patient first
      const patient = await prisma.prisma.patient.create({
        data: {
          name: 'Test',
          surname: 'Patient',
          fiscalCode: `TSTPAT${Date.now()}`,
          gender: 'M',
          ethnicity: 'Caucasian',
          birthDate: new Date(),
          birthPlace: 'TestCity',
        },
      });

      // 1. Create an item in the current version
      const item = await service.create({
        templateVersionId: TEST_TEMPLATE_ID,
        label: 'Original Item',
        type: 'text',
        values: [{ label: 'v', type: 'text' }],
      });

      // 2. Create a Visit using this template version to "lock" it
      const visit = await prisma.prisma.visit.create({
        data: {
          templateVersionId: TEST_TEMPLATE_ID,
          patientId: patient.id,
          date: new Date(),
          status: 'draft',
        },
      });

      // 3. Update the item - this should trigger a fork
      const updated = await service.update(item.id, { label: 'Forked Label' });

      // 4. Verify version changed
      expect(updated.templateVersionId).not.toBe(TEST_TEMPLATE_ID);
      expect(updated.label).toBe('Forked Label');

      // 5. Verify the old version still has the old item label
      const oldVersionItem = await prisma.prisma.itemDef.findUnique({ where: { id: item.id } });
      expect(oldVersionItem?.label).toBe('Original Item');

      // Cleanup
      await prisma.prisma.visit.delete({ where: { id: visit.id } });
      await prisma.prisma.patient.delete({ where: { id: patient.id } });

      // Cleanup the NEW template version created by the fork
      await prisma.prisma.valueDef.deleteMany({
        where: { itemDef: { templateVersionId: updated.templateVersionId } },
      });
      await prisma.prisma.itemDef.deleteMany({
        where: { templateVersionId: updated.templateVersionId },
      });
      await prisma.prisma.templateVersion.delete({ where: { id: updated.templateVersionId } });
    });
  });
});
