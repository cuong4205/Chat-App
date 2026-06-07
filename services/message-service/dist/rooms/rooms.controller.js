"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.RoomsController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const jwt_ws_guard_1 = require("../gateway/guards/jwt-ws.guard");
const rooms_service_1 = require("./rooms.service");
const room_dto_1 = require("./dto/room.dto");
let RoomsController = class RoomsController {
    constructor(svc) {
        this.svc = svc;
    }
    getAllRooms() {
        return this.svc.getAllRoom();
    }
    getRooms(r) {
        return this.svc.getRoomsForUser(r.user.id);
    }
    getRoom(id, r) {
        return this.svc.assertMember(id, r.user.id).then(() => this.svc.findByIdOrFail(id));
    }
    createDirect(dto, r) {
        return this.svc.getOrCreateDirect(r.user.id, dto.targetUserId);
    }
    createGroup(dto, r) {
        return this.svc.createGroup(dto.name, dto.description, dto.memberIds, r.user.id);
    }
    addMember(id, dto, r) {
        return this.svc.addMember(id, dto.userId, r.user.id);
    }
    removeMember(id, uid, r) {
        return this.svc.removeMember(id, uid, r.user.id);
    }
};
exports.RoomsController = RoomsController;
__decorate([
    (0, common_1.Get)('all'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], RoomsController.prototype, "getAllRooms", null);
__decorate([
    (0, common_1.Get)(),
    __param(0, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], RoomsController.prototype, "getRooms", null);
__decorate([
    (0, common_1.Get)(':id'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], RoomsController.prototype, "getRoom", null);
__decorate([
    (0, common_1.Post)('direct'),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [room_dto_1.CreateDirectRoomDto, Object]),
    __metadata("design:returntype", void 0)
], RoomsController.prototype, "createDirect", null);
__decorate([
    (0, common_1.Post)('group'),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [room_dto_1.CreateGroupRoomDto, Object]),
    __metadata("design:returntype", void 0)
], RoomsController.prototype, "createGroup", null);
__decorate([
    (0, common_1.Post)(':id/members'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, room_dto_1.AddMemberDto, Object]),
    __metadata("design:returntype", void 0)
], RoomsController.prototype, "addMember", null);
__decorate([
    (0, common_1.Delete)(':id/members/:userId'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Param)('userId')),
    __param(2, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object]),
    __metadata("design:returntype", void 0)
], RoomsController.prototype, "removeMember", null);
exports.RoomsController = RoomsController = __decorate([
    (0, swagger_1.ApiTags)('rooms'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.UseGuards)(jwt_ws_guard_1.JwtAuthGuard),
    (0, common_1.Controller)('rooms'),
    __metadata("design:paramtypes", [rooms_service_1.RoomsService])
], RoomsController);
//# sourceMappingURL=rooms.controller.js.map