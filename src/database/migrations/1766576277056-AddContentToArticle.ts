import { MigrationInterface, QueryRunner } from "typeorm";

export class AddContentToArticle1766576277056 implements MigrationInterface {
    name = 'AddContentToArticle1766576277056'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "articles" ADD "content" text NOT NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "articles" DROP COLUMN "content"`);
    }

}
